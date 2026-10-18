import assert from "node:assert/strict";
import test from "node:test";
import { ApiError, fetchJson } from "./apiTransport";

test("an offline fetch failure becomes a readable network error", async () => {
  const offline = (async () => { throw new TypeError("Network request failed"); }) as unknown as typeof fetch;
  await assert.rejects(fetchJson("https://api.example.invalid/x", {}, 1_000, offline), (error: unknown) =>
    error instanceof ApiError && error.code === "NETWORK_ERROR" && /offline/i.test(error.message));
});

test("a slow server still reports a timeout, not an offline device", async () => {
  const hang = ((_url: string, init: RequestInit) => new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(new Error("aborted"))))) as unknown as typeof fetch;
  await assert.rejects(fetchJson("https://api.example.invalid/x", {}, 20, hang), (error: unknown) =>
    error instanceof ApiError && error.code === "TIMEOUT");
});
