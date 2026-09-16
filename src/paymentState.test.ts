import assert from "node:assert/strict";
import test from "node:test";
import { createCheckoutAttempt, paymentOutcome } from "./paymentState";

test("checkout retries reuse a valid key but changed orders receive a new key", () => {
  const attempt = createCheckoutAttempt();
  const payload = { source: "store", items: [{ productId: "123", qty: 1 }], deliveryAddress: "Test address" };
  const first = attempt(payload);
  assert.match(first.checkoutKey, /^[A-Za-z0-9_-]{16,100}$/);
  assert.equal(attempt({ ...payload }).checkoutKey, first.checkoutKey);
  assert.notEqual(attempt({ ...payload, deliveryAddress: "Updated address" }).checkoutKey, first.checkoutKey);
});

test("only verified paid and fulfilled orders show confirmation", () => {
  const paid = { verified: true, fulfillmentPending: false, order: { status: "paid", fulfillmentStatus: "ready" } };
  assert.equal(paymentOutcome(paid).ready, true);
  assert.equal(paymentOutcome({ ...paid, fulfillmentPending: true }).ready, false);
  assert.equal(paymentOutcome({ ...paid, order: { status: "paid", fulfillmentStatus: "refund_required" } }).title, "Refund pending");
  assert.equal(paymentOutcome({ ...paid, order: { ...paid.order, refund: { status: "processed" } } }).title, "Payment refunded");
  assert.equal(paymentOutcome({ ...paid, verified: false }).ready, false);
  assert.equal(paymentOutcome(undefined).ready, false);
});
