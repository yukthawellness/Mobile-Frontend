export async function enablePeriodicHealthSync(_options?: { background?: boolean }) {
  return false;
}

export async function syncHealthData() {
  return null;
}

export function startForegroundHealthSync() {
  return () => undefined;
}

export async function disablePeriodicHealthSync() {}
