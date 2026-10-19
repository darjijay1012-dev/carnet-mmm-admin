import { test } from "node:test";
import assert from "node:assert/strict";

import { toApiStatus, toApiStatusOrDrop } from "./status-param.ts";

test("capitalises the single-word values the API enums use", () => {
  assert.equal(toApiStatus("all"), "All");
  assert.equal(toApiStatus("active"), "Active");
  assert.equal(toApiStatus("blocked"), "Blocked");
  assert.equal(toApiStatus("pending"), "Pending");
  assert.equal(toApiStatus("approved"), "Approved");
  assert.equal(toApiStatus("rejected"), "Rejected");
  assert.equal(toApiStatus("flagged"), "Flagged");
  assert.equal(toApiStatus("captured"), "Captured");
  assert.equal(toApiStatus("refunded"), "Refunded");
  assert.equal(toApiStatus("collected"), "Collected");
});

test("keeps minor words lowercase, matching the API enums exactly", () => {
  // delivery.validation.js → "Out for Delivery"
  assert.equal(toApiStatus("out for delivery"), "Out for Delivery");
  // products.validation.js → "Out of Stock"
  assert.equal(toApiStatus("out of stock"), "Out of Stock");
});

test("normalises separators used in UI state", () => {
  assert.equal(toApiStatus("out_of_stock"), "Out of Stock");
  assert.equal(toApiStatus("out-for-delivery"), "Out for Delivery");
  assert.equal(toApiStatus("  all  "), "All");
});

test("leaves already-correct Title Case untouched (Delivery page sends these)", () => {
  assert.equal(toApiStatus("Dispatched"), "Dispatched");
  assert.equal(toApiStatus("Out for Delivery"), "Out for Delivery");
  assert.equal(toApiStatus("All"), "All");
});

test("empty-ish input means no filter rather than a value the API rejects", () => {
  assert.equal(toApiStatus(undefined), undefined);
  assert.equal(toApiStatus(null), undefined);
  assert.equal(toApiStatus(""), undefined);
  assert.equal(toApiStatus("   "), undefined);
});

test("drops UI-only values that have no API enum member", () => {
  // customers: the UI offers "inactive", the API enum does not have it
  assert.equal(toApiStatusOrDrop("inactive", ["inactive"]), undefined);
  // payments: the UI offers "authorized", the API enum does not have it
  assert.equal(toApiStatusOrDrop("authorized", ["authorized"]), undefined);
  // anything else still normalises
  assert.equal(toApiStatusOrDrop("active", ["inactive"]), "Active");
  assert.equal(toApiStatusOrDrop("all", ["inactive"]), "All");
});
