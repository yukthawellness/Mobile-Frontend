export type Metrics = {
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

// Mirrors the server's accepted ranges (backend devices.routes.js healthSyncSchema). The server
// rejects the whole sync for one out-of-range value, so drop that value and keep the rest.
const accepted: Record<keyof Metrics, [number, number]> = {
  steps: [0, 500000], heartRateBpm: [20, 300], restingHeartRateBpm: [20, 300], hrvMs: [0, 300],
  sleepHours: [0, 24], activeEnergyKcal: [0, 20000], weightKg: [10, 500], latestGlucoseMgDl: [20, 2000],
  systolicMmHg: [50, 300], diastolicMmHg: [20, 200]
};
export function withinAcceptedRanges(metrics: Metrics): Metrics {
  const kept = Object.fromEntries(Object.entries(metrics).filter(([key, value]) => {
    const range = accepted[key as keyof Metrics];
    return value !== undefined && range && value >= range[0] && value <= range[1];
  })) as Metrics;
  return { ...kept, systolicMmHg: undefined, diastolicMmHg: undefined, ...bloodPressure(kept.systolicMmHg, kept.diastolicMmHg) };
}

// The server rejects half a reading, so send the pair or neither. Platforms store the two
// numbers as separate samples and can easily hand back only one of them.
export const bloodPressure = (systolicMmHg?: number, diastolicMmHg?: number) =>
  systolicMmHg !== undefined && diastolicMmHg !== undefined && diastolicMmHg < systolicMmHg
    ? { systolicMmHg, diastolicMmHg }
    : {};
