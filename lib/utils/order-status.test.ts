import assert from "node:assert/strict";
import { test } from "node:test";

import { nextOrderStep, statusWords } from "./order-status.ts";

test("one next step from new to delivered, then none", () => {
  const seen: string[] = [];
  let status: string = "Placed";
  for (let step = nextOrderStep({ status }); step; step = nextOrderStep({ status })) {
    seen.push(step.button);
    status = step.to;
  }
  assert.deepEqual(seen, ["Confirm order", "Mark as packed", "Mark as sent", "Mark as delivered"]);
  assert.equal(status, "Delivered");
  assert.equal(nextOrderStep({ status: "Out for Delivery" })?.to, "Delivered");
});

test("nothing to press for an order that is unpaid, cancelled or being returned", () => {
  assert.equal(nextOrderStep({ status: "Placed", paymentMethod: "UPI", paymentStatus: "pending" }), null);
  assert.equal(nextOrderStep({ status: "Cancelled" }), null);
  assert.equal(nextOrderStep({ status: "Return Requested" }), null);
  // Cash on delivery is always "pending" until it arrives.
  assert.equal(nextOrderStep({ status: "Placed", paymentMethod: "COD", paymentStatus: "pending" })?.to, "Confirmed");
});

test("sending and delivering ask first; confirming and packing do not", () => {
  assert.deepEqual(
    ["Placed", "Confirmed", "Packed", "Dispatched"].map((status) => nextOrderStep({ status })?.asks),
    [false, false, true, true],
  );
});

test("plain words, and anything unknown as it is", () => {
  assert.equal(statusWords("Placed"), "New");
  assert.equal(statusWords("Dispatched"), "Sent");
  assert.equal(statusWords("Captured"), "Paid");
  assert.equal(statusWords("Packed"), "Packed");
});
