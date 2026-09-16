import assert from "node:assert/strict";
import test from "node:test";
import { createApiClient } from "./apiClient";
import { ApiError } from "./apiTransport";
import { createSessionStore } from "./sessionStore";

function storage() {
  const values = new Map<string, string>([["accessToken", "old-access"], ["refreshToken", "old-refresh"]]);
  return { values, async getItemAsync(key: string) { return values.get(key) ?? null; }, async setItemAsync(key: string, value: string) { values.set(key, value); }, async deleteItemAsync(key: string) { values.delete(key); } };
}
const reply = (status: number, data: unknown = {}, error = "failed") => new Response(JSON.stringify({ success: status === 200, data, error: { message: error } }), { status });
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(r => { resolve = r; }); return { promise, resolve }; };

test("offline startup profile requests retain stored credentials", async () => {
  const store = storage();
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async () => { throw new TypeError("offline"); } });
  await assert.rejects(client.api.getFresh("/users/me"), /offline/);
  assert.equal(store.values.get("refreshToken"), "old-refresh");
});

test("refresh 503 and timeout retain valid sessions", async () => {
  for (const failure of ["503", "timeout"]) {
    const store = storage();
    const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", timeoutMs: 25, fetcher: async url => {
      if (String(url).endsWith("/auth/refresh")) return failure === "503" ? reply(503) : new Promise<Response>(() => {});
      return reply(401);
    } });
    await assert.rejects(client.api.getFresh("/users/me"), (error: unknown) => error instanceof ApiError && (failure === "503" ? error.status === 503 : error.code === "TIMEOUT"));
    assert.equal(store.values.get("refreshToken"), "old-refresh");
  }
});

test("invalid refresh credentials are removed", async () => {
  const store = storage(); const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async () => reply(401) });
  await assert.rejects(client.api.getFresh("/users/me"), (error: unknown) => error instanceof ApiError && error.status === 401);
  assert.equal(store.values.has("refreshToken"), false);
});

test("timeout remains active while the response body stalls", async () => {
  const store = storage(); let signal: AbortSignal | null | undefined;
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", timeoutMs: 25, fetcher: async (_url, init) => {
    signal = init?.signal;
    return { status: 200, ok: true, text: () => new Promise<string>(() => {}) } as Response;
  } });
  await assert.rejects(client.api.getFresh("/users/me"), (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT");
  assert.equal(signal?.aborted, true);
});

test("concurrent 401 responses rotate refresh tokens once", async () => {
  const store = storage(); let refreshes = 0;
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async (url, init) => {
    if (String(url).endsWith("/auth/refresh")) { refreshes++; await new Promise(resolve => setTimeout(resolve, 10)); return reply(200, { accessToken: "new-access", refreshToken: "new-refresh" }); }
    return new Headers(init?.headers).get("Authorization") === "Bearer new-access" ? reply(200, { ok: true }) : reply(401);
  } });
  const results = await Promise.all([client.api.getFresh("/users/me"), client.api.getFresh("/tracking/progress")]);
  assert.deepEqual(results, [{ ok: true }, { ok: true }]);
  assert.equal(refreshes, 1);
});

test("logout during refresh cannot restore credentials", async () => {
  const store = storage(); const started = deferred<void>(); const finish = deferred<Response>();
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async url => {
    if (String(url).endsWith("/auth/refresh")) { started.resolve(); return finish.promise; }
    if (String(url).endsWith("/auth/logout")) return reply(200);
    return reply(401);
  } });
  const result = client.api.getFresh("/users/me");
  const checked = assert.rejects(result);
  await started.promise;
  await client.signOut();
  finish.resolve(reply(200, { accessToken: "new-access", refreshToken: "new-refresh" }));
  await checked;
  assert.equal(store.values.has("accessToken"), false);
  assert.equal(store.values.has("refreshToken"), false);
});

test("a prior account refresh cannot overwrite a newly signed-in account", async () => {
  const store = storage(); const started = deferred<void>(); const finish = deferred<Response>();
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async url => {
    if (String(url).endsWith("/auth/refresh")) { started.resolve(); return finish.promise; }
    return reply(401);
  } });
  const checked = assert.rejects(client.api.getFresh("/users/me"));
  await started.promise;
  await client.saveTokens({ accessToken: "account-b", refreshToken: "refresh-b" });
  finish.resolve(reply(200, { accessToken: "account-a", refreshToken: "refresh-a" }));
  await checked;
  assert.equal(store.values.get("accessToken"), "account-b");
});

test("logout during secure-storage writes queues deletion after those writes", async () => {
  const store = storage(); const entered = deferred<void>(); const release = deferred<void>();
  const original = store.setItemAsync;
  store.setItemAsync = async (key, value) => { entered.resolve(); await release.promise; await original(key, value); };
  const session = createSessionStore(store);
  const writing = session.save({ accessToken: "new", refreshToken: "new" }, session.generation());
  await entered.promise;
  const clearing = session.clear();
  release.resolve();
  assert.equal(await writing, false);
  await clearing;
  assert.equal(store.values.size, 0);
});


test("health consent is cleared on logout and cannot be restored by a stale setup", async () => {
  const store = storage(); const session = createSessionStore(store);
  const generation = session.generation();
  assert.equal(await session.setHealthSyncOwner("account-a", generation), true);
  await session.end();
  assert.equal(await session.setHealthSyncOwner("account-a", generation), false);
  assert.equal(store.values.has("healthSyncEnabled"), false);
  assert.equal(store.values.has("healthSyncUserId"), false);
});

test("health sync prepared by another session never reaches the network", async () => {
  const store = storage(); let calls = 0;
  const client = createApiClient({ storage: store, apiUrl: "https://example.invalid", fetcher: async () => { calls++; return reply(200); } });
  const oldGeneration = client.sessionGeneration();
  await client.saveTokens({ accessToken: "account-b", refreshToken: "refresh-b" });
  await assert.rejects(client.api.post("/devices/health/sync", { metrics: { steps: 1 } }, oldGeneration), (error: unknown) => error instanceof ApiError && error.code === "SESSION_CHANGED");
  assert.equal(calls, 0);
});
