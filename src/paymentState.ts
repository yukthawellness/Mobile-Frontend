export function createCheckoutAttempt() {
  let fingerprint = "";
  let key = "";
  return (payload: Record<string, unknown>) => {
    const next = JSON.stringify(payload);
    if (next !== fingerprint || !key) {
      fingerprint = next;
      key = `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    }
    return { ...payload, checkoutKey: key };
  };
}

export function paymentOutcome(verified: any): { ready: boolean; title: string; message: string } {
  const order = verified?.order;
  if (order?.fulfillmentStatus === "refund_required" || order?.refund?.status) return {
    ready: false, title: order?.refund?.status === "processed" ? "Payment refunded" : "Refund pending",
    message: "This order could not be fulfilled. Check order history for refund updates."
  };
  if (!verified?.verified || order?.status !== "paid" || verified.fulfillmentPending || order.fulfillmentStatus !== "ready") return {
    ready: false, title: "Confirmation pending", message: "Your order is awaiting confirmation. Check order history before making another payment."
  };
  return { ready: true, title: "Order confirmed", message: "Payment received and your order is confirmed." };
}
