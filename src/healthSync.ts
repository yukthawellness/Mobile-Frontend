import { AppState, Platform } from "react-native";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { api, sessionGeneration, setHealthSyncOwner } from "./api";
import { secureStorage } from "./secureStorage";

export const HEALTH_SYNC_TASK = "yuktha-periodic-health-sync";
let syncRevision = 0;
const SYNC_INTERVAL_MS = 15 * 60 * 1000;

type Metrics = {
  steps?: number;
  heartRateBpm?: number;
  restingHeartRateBpm?: number;
  hrvMs?: number;
  sleepHours?: number;
  activeEnergyKcal?: number;
  weightKg?: number;
  latestGlucoseMgDl?: number;
  systolicMmHg?: number;
  diastolicMmHg?: number;
};

const average = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const finite = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : undefined;

// The server rejects half a reading, so send the pair or neither. Platforms store the two
// numbers as separate samples and can easily hand back only one of them.
const bloodPressure = (systolicMmHg?: number, diastolicMmHg?: number) =>
  systolicMmHg !== undefined && diastolicMmHg !== undefined && diastolicMmHg < systolicMmHg
    ? { systolicMmHg, diastolicMmHg }
    : {};

async function readAppleHealth(startDate: string, endDate: string): Promise<Metrics> {
  const health = await import("@kingstinct/react-native-healthkit");
  const filter = { date: { startDate: new Date(startDate), endDate: new Date(endDate) } };
  const safeStatistics = async (identifier: string, statistics: string[], unit: string) => {
    try { return await health.queryStatisticsForQuantity(identifier as any, statistics as any, { filter, unit } as any); } catch { return null; }
  };
  const safeSleep = async () => {
    try { return await health.queryCategorySamples("HKCategoryTypeIdentifierSleepAnalysis", { filter, limit: 0, ascending: true }); } catch { return []; }
  };
  const [steps, heartRates, resting, hrv, sleep, energy, weight, glucose, systolic, diastolic] = await Promise.all([
    safeStatistics("HKQuantityTypeIdentifierStepCount", ["cumulativeSum"], "count"),
    safeStatistics("HKQuantityTypeIdentifierHeartRate", ["discreteAverage"], "count/min"),
    safeStatistics("HKQuantityTypeIdentifierRestingHeartRate", ["mostRecent"], "count/min"),
    safeStatistics("HKQuantityTypeIdentifierHeartRateVariabilitySDNN", ["mostRecent"], "ms"),
    safeSleep(),
    safeStatistics("HKQuantityTypeIdentifierActiveEnergyBurned", ["cumulativeSum"], "kcal"),
    safeStatistics("HKQuantityTypeIdentifierBodyMass", ["mostRecent"], "kg"),
    safeStatistics("HKQuantityTypeIdentifierBloodGlucose", ["mostRecent"], "mg/dL"),
    safeStatistics("HKQuantityTypeIdentifierBloodPressureSystolic", ["mostRecent"], "mmHg"),
    safeStatistics("HKQuantityTypeIdentifierBloodPressureDiastolic", ["mostRecent"], "mmHg")
  ]);
  const asleep = sleep.filter(record => [1, 3, 4, 5].includes(record.value));
  const intervals = asleep.map(record => [record.startDate.getTime(), record.endDate.getTime()] as const).sort((a, b) => a[0] - b[0]);
  const sleepMs = intervals.reduce((state, [start, end]) => {
    const last = state.at(-1);
    if (!last || start > last[1]) state.push([start, end]);
    else last[1] = Math.max(last[1], end);
    return state;
  }, [] as [number, number][]).reduce((total, [start, end]) => total + Math.max(0, end - start), 0);
  return {
    steps: finite(steps?.sumQuantity?.quantity),
    heartRateBpm: finite(heartRates?.averageQuantity?.quantity),
    restingHeartRateBpm: finite(resting?.mostRecentQuantity?.quantity),
    hrvMs: finite(hrv?.mostRecentQuantity?.quantity),
    sleepHours: sleepMs ? sleepMs / 3_600_000 : undefined,
    activeEnergyKcal: finite(energy?.sumQuantity?.quantity),
    weightKg: finite(weight?.mostRecentQuantity?.quantity),
    latestGlucoseMgDl: finite(glucose?.mostRecentQuantity?.quantity),
    ...bloodPressure(finite(systolic?.mostRecentQuantity?.quantity), finite(diastolic?.mostRecentQuantity?.quantity))
  };
}

async function readHealthConnect(startTime: string, endTime: string): Promise<Metrics> {
  const hc = await import("react-native-health-connect");
  if (!await hc.initialize()) throw new Error("Health Connect is unavailable");
  const timeRangeFilter = { operator: "between", startTime, endTime } as const;
  const read = async (type: any) => { try { return (await hc.readRecords(type, { timeRangeFilter } as any)).records as any[]; } catch { return []; } };
  const aggregate = async (recordType: any) => { try { return await hc.aggregateRecord({ recordType, timeRangeFilter } as any) as any; } catch { return null; } };
  const [steps, heartRates, resting, sleep, energy, weights, glucose, pressures, hrv] = await Promise.all([
    aggregate("Steps"), aggregate("HeartRate"), aggregate("RestingHeartRate"), aggregate("SleepSession"), aggregate("ActiveCaloriesBurned"), read("Weight"), read("BloodGlucose"), read("BloodPressure"), read("HeartRateVariabilityRmssd")
  ]);
  const latest = (records: any[]) => [...records].sort((a, b) => new Date(a.time || a.endTime).getTime() - new Date(b.time || b.endTime).getTime()).at(-1);
  return {
    steps: finite(steps?.COUNT_TOTAL),
    heartRateBpm: finite(heartRates?.BPM_AVG),
    restingHeartRateBpm: finite(resting?.BPM_AVG),
    hrvMs: finite(latest(hrv)?.heartRateVariabilityMillis),
    sleepHours: finite(sleep?.SLEEP_DURATION_TOTAL) ? Number(sleep.SLEEP_DURATION_TOTAL) / 3_600 : undefined,
    activeEnergyKcal: finite(energy?.ACTIVE_CALORIES_TOTAL?.inKilocalories),
    weightKg: finite(latest(weights)?.weight?.inKilograms),
    latestGlucoseMgDl: finite(latest(glucose)?.level?.inMilligramsPerDeciliter),
    ...bloodPressure(finite(latest(pressures)?.systolic?.inMillimetersOfMercury), finite(latest(pressures)?.diastolic?.inMillimetersOfMercury))
  };
}

export async function syncHealthData() {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return { skipped: true, reason: "unsupported_platform" };
  const generation = sessionGeneration();
  const revision = syncRevision;
  if (!await secureStorage.getItemAsync("accessToken")) return { skipped: true, reason: "signed_out" };
  if (await secureStorage.getItemAsync("healthSyncEnabled") !== "true") return { skipped: true, reason: "not_connected" };
  const owner = await secureStorage.getItemAsync("healthSyncUserId");
  const user = await api.getFresh<{ id: string }>("/users/me");
  if (!owner || owner !== user.id || generation !== sessionGeneration()) return { skipped: true, reason: "session_changed" };
  const end = new Date();
  const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
  const metrics = Platform.OS === "ios" ? await readAppleHealth(start.toISOString(), end.toISOString()) : await readHealthConnect(start.toISOString(), end.toISOString());
  if (!Object.values(metrics).some(value => value !== undefined)) return { skipped: true, reason: "no_health_data" };
  if (revision !== syncRevision || await secureStorage.getItemAsync("healthSyncEnabled") !== "true") return { skipped: true, reason: "disconnected" };
  const result = await api.post<any>("/devices/health/sync", { source: Platform.OS === "ios" ? "apple_health" : "health_connect", capturedAt: end.toISOString(), windowStart: start.toISOString(), windowEnd: end.toISOString(), metrics }, generation);
  return result;
}

if (!TaskManager.isTaskDefined(HEALTH_SYNC_TASK)) {
  TaskManager.defineTask(HEALTH_SYNC_TASK, async () => {
    try { await syncHealthData(); return BackgroundTask.BackgroundTaskResult.Success; }
    catch (error) { console.warn("Background health sync failed", error); return BackgroundTask.BackgroundTaskResult.Failed; }
  });
}

export async function enablePeriodicHealthSync({ background = true }: { background?: boolean } = {}) {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  const generation = sessionGeneration();
  const user = await api.getFresh<{ id: string }>("/users/me");
  if (generation !== sessionGeneration()) return false;
  await api.post("/devices/health/connect", {}, generation);
  if (!await setHealthSyncOwner(user.id, generation)) return false;
  if (!background) return false;
  if (!await TaskManager.isTaskRegisteredAsync(HEALTH_SYNC_TASK)) await BackgroundTask.registerTaskAsync(HEALTH_SYNC_TASK, { minimumInterval: 15 });
  return true;
}

export function startForegroundHealthSync() {
  let lastRun = 0;
  const run = () => {
    if (Date.now() - lastRun < SYNC_INTERVAL_MS) return;
    lastRun = Date.now();
    void syncHealthData().catch(error => console.warn("Health sync failed", error));
  };
  run();
  const timer = setInterval(run, SYNC_INTERVAL_MS);
  const state = AppState.addEventListener("change", next => { if (next === "active") run(); });
  return () => { clearInterval(timer); state.remove(); };
}

export async function disablePeriodicHealthSync() {
  syncRevision += 1;
  await secureStorage.deleteItemAsync("healthSyncEnabled");
  await secureStorage.deleteItemAsync("healthSyncUserId");
  if (await TaskManager.isTaskRegisteredAsync(HEALTH_SYNC_TASK)) await BackgroundTask.unregisterTaskAsync(HEALTH_SYNC_TASK);
}
