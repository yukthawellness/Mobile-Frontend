import assert from "node:assert/strict";
import test from "node:test";
import { providerBadge, readConnectReturn, syncErrorMessage } from "./wearableConnect";

const label = (provider: string) => ({ oura: "Oura Ring", google_health: "Google Health" } as Record<string, string>)[provider] || "";

test("a normal visit to the Devices screen is not treated as an OAuth return", () => {
  assert.equal(readConnectReturn(undefined, label), null);
  assert.equal(readConnectReturn({ type: "devices" }, label), null);
  assert.equal(readConnectReturn({ type: "devices", status: "something-else" }, label), null);
});

test("a successful connection asks for an immediate sync", () => {
  assert.deepEqual(readConnectReturn({ type: "devices", provider: "oura", status: "connected" }, label), {
    provider: "oura", message: "Oura Ring connected. Fetching your latest data...", syncNow: true
  });
});

test("a refused or failed connection explains itself and does not sync", () => {
  const denied = readConnectReturn({ provider: "google_health", status: "denied" }, label);
  assert.equal(denied?.syncNow, false);
  assert.match(denied!.message, /didn't allow access to Google Health/);
  const expired = readConnectReturn({ provider: "oura", status: "error", reason: "INVALID_OAUTH_STATE" }, label);
  assert.equal(expired?.syncNow, false);
  assert.match(expired!.message, /expired or was already used/);
  const unknown = readConnectReturn({ provider: "oura", status: "error", reason: "CONNECTION_FAILED" }, label);
  assert.equal(unknown!.message, "We couldn't connect Oura Ring. Please try again.");
});

test("provider badges tell the member what they can do", () => {
  assert.equal(providerBadge({ configured: true }).label, "AVAILABLE");
  assert.equal(providerBadge({ configured: false }).label, "COMING SOON");
  assert.equal(providerBadge({ configured: true, connection: { status: "connected" } }).tone, "green");
  assert.equal(providerBadge({ configured: true, connection: { status: "error" } }).label, "SYNC PROBLEM");
  assert.equal(providerBadge({ retired: true, connection: { status: "connected" } }).label, "NO LONGER SUPPORTED");
});

test("sync errors read as next steps", () => {
  assert.match(syncErrorMessage({ code: "NO_RECENT_HEALTH_DATA", message: "x" }, "Oura Ring"), /no recent data yet/);
  assert.match(syncErrorMessage({ code: "WEARABLE_RECONNECT_REQUIRED", message: "x" }, "Oura Ring"), /connect it again/);
  assert.equal(syncErrorMessage(new Error("Server said no"), "Oura Ring"), "Server said no");
});
