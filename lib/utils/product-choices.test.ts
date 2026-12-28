import { test } from "node:test";
import assert from "node:assert/strict";

import {
  carryStock, cellKey, combinations, describe, guessKind, hasChoice, percentOff, priceFor, priceProblem, priceRows,
  readPrices, soldCells, stockProblem, stockTable, suggestions, totalStock,
  type Cells, type ChoiceGroup,
} from "./product-choices.ts";

const group = (key: string, ...values: string[]): ChoiceGroup => ({ key, label: key, values: values.map((value) => ({ value, images: [] })) });
const cellsOf = (...rows: [Record<string, string>, string, string?][]): Cells =>
  Object.fromEntries(rows.map(([options, stock, id]) => [cellKey(options), { options, stock, id }]));

test("the name says what it is, spelling mistakes included", () => {
  assert.equal(guessKind("VISION EXECUTIVE DAIRY"), "book");
  assert.equal(guessKind("VISION RAGISTER 2 QUARED"), "book");
  assert.equal(guessKind("VISION CASH CREDIT MEMO BOOK NO 1"), "book");
  assert.equal(guessKind("NATRAJ 621 PENCIL"), "pen");
  assert.equal(guessKind("VISION PROJECT PAPAER DESIGN"), "paper");
  assert.equal(guessKind("VISION WORLD MAP"), "paper");
  assert.equal(guessKind("Camel Watercolour brush"), "art");
  assert.equal(guessKind("Fevicol"), null);
  assert.deepEqual(suggestions("size", "book").slice(0, 2), ["A4", "A5"]);
  assert.deepEqual(suggestions("size", "other"), ["Small", "Medium", "Large"]);
});

test("one value is a fact, two are a choice; the table has a column per colour", () => {
  assert.equal(hasChoice([group("size", "A5"), group("lines", "Single line")]), false);
  const g = [group("size", "A4", "A5"), group("lines", "Single line"), group("pages"), group("color", "Red", "Blue")];
  assert.equal(combinations(g).length, 4);
  const t = stockTable(g);
  assert.deepEqual(t.rows, [{ size: "A4", lines: "Single line" }, { size: "A5", lines: "Single line" }]);
  assert.deepEqual(t.columns.map((c) => c?.value), ["Red", "Blue"]);
  assert.equal(describe(g, { size: "A4", lines: "Single line", color: "Red" }), "A4 · Red");
  assert.deepEqual(stockTable([group("size", "A4", "A5"), group("color", "Red")]).columns, [null]);
});

test("ticking a second size keeps the stock already entered", () => {
  const r = carryStock([group("size", "A4")], [group("size", "A4", "A5")], {}, "20");
  assert.deepEqual(Object.values(r.cells).map((c) => [c.options.size, c.stock]), [["A4", "20"]]);
});

test("adding another kind of choice keeps stock and identity", () => {
  const before = [group("size", "A4", "A5")];
  const cells = cellsOf([{ size: "A4" }, "5", "v1"], [{ size: "A5" }, "0", "v2"]);
  const after = [group("size", "A4", "A5"), group("lines", "Single line", "Double line")];
  const r = carryStock(before, after, cells, "");
  assert.deepEqual(soldCells(after, r.cells).map((c) => [describe(after, c.options), c.stock, c.id]), [
    ["A4 · Single line", "5", "v1"], ["A5 · Single line", "0", "v2"],
  ]);
  // Taken off again: back to one line per size.
  const back = carryStock(after, before, r.cells, "");
  assert.deepEqual(soldCells(before, back.cells).map((c) => [c.options.size, c.stock, c.id]), [["A4", "5", "v1"], ["A5", "0", "v2"]]);
  // Down to one size: a single product with all of the stock.
  assert.equal(carryStock(before, [group("size", "A4")], cells, "").plainStock, "5");
});

test("unticking and ticking a size again brings its stock back", () => {
  const all = [group("size", "A4", "A5", "A3")];
  const cells = cellsOf([{ size: "A4" }, "1"], [{ size: "A5" }, "2"], [{ size: "A3" }, "3"]);
  const less = carryStock(all, [group("size", "A4", "A5")], cells, "");
  assert.equal(totalStock([group("size", "A4", "A5")], less.cells), 3);
  assert.equal(totalStock(all, carryStock([group("size", "A4", "A5")], all, less.cells, "").cells), 6);
});

test("prices are read back the way they were entered", () => {
  const g = [group("size", "A4", "A5"), group("color", "Red", "Blue")];
  const p = (sale: string) => ({ mrp: "200", sale });
  const sold = (a4: string, a5: string, blueA5 = a5) => [
    { options: { size: "A4", color: "Red" }, price: p(a4) }, { options: { size: "A4", color: "Blue" }, price: p(a4) },
    { options: { size: "A5", color: "Red" }, price: p(a5) }, { options: { size: "A5", color: "Blue" }, price: p(blueA5) },
  ];
  assert.deepEqual(readPrices(g, sold("150", "150"), p("1")), { by: "same", base: p("150"), prices: {} });
  const bySize = readPrices(g, sold("150", "90"), p("90"));
  assert.equal(bySize.by, "size");
  assert.deepEqual(priceFor("size", bySize.base, bySize.prices, { size: "A4", color: "Blue" }), p("150"));
  assert.deepEqual(priceRows(g, {}, "size").map((r) => r.label), ["A4", "A5"]);
  const each = readPrices(g, sold("150", "90", "95"), p("90"));
  assert.equal(each.by, "each");
  assert.deepEqual(priceFor("each", each.base, each.prices, { size: "A5", color: "Blue" }), p("95"));
});

test("problems are said in the owner's words", () => {
  const g = [group("size", "A4", "A5")];
  assert.equal(stockProblem(g, {}), "Enter how many you have");
  assert.equal(stockProblem(g, cellsOf([{ size: "A4" }, "5"])), "Enter how many A5 you have, or untick it");
  assert.equal(stockProblem(g, cellsOf([{ size: "A4" }, "5"], [{ size: "A5" }, "1.5"])), "A5: stock must be a whole number");
  assert.equal(stockProblem(g, cellsOf([{ size: "A4" }, "5"], [{ size: "A5" }, "0"])), null);
  const many = ["size", "lines", "pages"].map((k) => group(k, "1", "2", "3", "4", "5", "6", "7"));
  assert.match(stockProblem(many, {})!, /343 different items/);
  assert.equal(priceProblem({ mrp: "", sale: "" }), "enter the MRP");
  assert.equal(priceProblem({ mrp: "100", sale: "120" }, "A4"), "A4: selling price can't be more than the MRP");
  assert.equal(priceProblem({ mrp: "100", sale: "75" }), null);
  assert.equal(percentOff({ mrp: "100", sale: "75" }), 25);
});
