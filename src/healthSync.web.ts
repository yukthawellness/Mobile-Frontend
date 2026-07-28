export async function enablePeriodicHealthSync() {
  return false;
}

export async function syncHealthData() {
  return null;
}

export function startForegroundHealthSync() {
  return () => undefined;
}
