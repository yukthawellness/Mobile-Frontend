export type Tokens = { accessToken: string; refreshToken: string };
export type TokenStorage = { getItemAsync(key: string): Promise<string | null>; setItemAsync(key: string, value: string): Promise<void>; deleteItemAsync(key: string): Promise<void> };

export function createSessionStore(storage: TokenStorage, onChange: () => void = () => {}) {
  const invalidationListeners = new Set<() => void>();
  let generation = 0;
  let writes: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(work: () => Promise<T>): Promise<T> => {
    const pending = writes.then(work, work);
    writes = pending.catch(() => {});
    return pending;
  };
  return {
    generation: () => generation,
    onInvalidated(listener: () => void) { invalidationListeners.add(listener); return () => { invalidationListeners.delete(listener); }; },
    async get(key: string) { await writes; return storage.getItemAsync(key); },
    save(tokens: Tokens, expected?: number) {
      const ownGeneration = expected ?? ++generation;
      if (expected === undefined) onChange();
      return enqueue(async () => {
        if (generation !== ownGeneration) return false;
        if (!tokens.accessToken || !tokens.refreshToken) throw new Error("Invalid session response");
        if (expected === undefined) {
          await storage.deleteItemAsync("healthSyncEnabled");
          await storage.deleteItemAsync("healthSyncUserId");
        }
        await storage.setItemAsync("refreshToken", tokens.refreshToken);
        await storage.setItemAsync("accessToken", tokens.accessToken);
        if (generation !== ownGeneration) return false;
        onChange();
        return true;
      });
    },
    setHealthSyncOwner(userId: string, expected: number) {
      return enqueue(async () => {
        if (generation !== expected) return false;
        await storage.setItemAsync("healthSyncUserId", userId);
        await storage.setItemAsync("healthSyncEnabled", "true");
        return generation === expected;
      });
    },
    end() {
      ++generation;
      onChange();
      return enqueue(async () => {
        const accessToken = await storage.getItemAsync("accessToken");
        const refreshToken = await storage.getItemAsync("refreshToken");
        const pushToken = await storage.getItemAsync("pushToken");
        await storage.deleteItemAsync("healthSyncEnabled");
        await storage.deleteItemAsync("healthSyncUserId");
        await storage.deleteItemAsync("accessToken");
        await storage.deleteItemAsync("refreshToken");
        await storage.deleteItemAsync("pushToken");
        return { accessToken, refreshToken, pushToken };
      });
    },
    clear(expected?: number) {
      if (expected !== undefined && expected !== generation) return Promise.resolve();
      ++generation;
      onChange();
      for (const listener of invalidationListeners) listener();
      return enqueue(async () => {
        await storage.deleteItemAsync("healthSyncEnabled");
        await storage.deleteItemAsync("healthSyncUserId");
        await storage.deleteItemAsync("accessToken");
        await storage.deleteItemAsync("refreshToken");
      });
    }
  };
}
