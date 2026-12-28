import { test } from "node:test";
import assert from "node:assert/strict";

import { PRODUCT_CSV_COLUMNS, COLUMN_GUIDE, buildFailedRowsCsv, buildProductTemplate, csvRow } from "./product-csv.ts";

const lines = (csv: string) => csv.replace(/^﻿/, "").trim().split("\r\n");

test("the template has every column, in the import's order, with a BOM for Excel", () => {
  const csv = buildProductTemplate();
  assert.ok(csv.startsWith("﻿"));
  const [header, ...rows] = lines(csv);
  assert.equal(header, PRODUCT_CSV_COLUMNS.join(","));
  assert.equal(rows.length, 2);
  for (const col of ["images", "description", "status", "gstRate", "hsnCode", "weightKg", "featured", "tags"]) {
    assert.ok(PRODUCT_CSV_COLUMNS.includes(col as (typeof PRODUCT_CSV_COLUMNS)[number]), col);
  }
});

test("the column guide explains every template column", () => {
  assert.deepEqual(COLUMN_GUIDE.map((c) => c.column), [...PRODUCT_CSV_COLUMNS]);
  assert.deepEqual(
    COLUMN_GUIDE.filter((c) => c.required).map((c) => c.column),
    ["name", "brand", "category", "mrp", "salePrice"],
  );
});

test("example rows use the store's own categories and EXAMPLE- SKUs the import refuses", () => {
  const csv = buildProductTemplate([
    { name: "Office Supplies", subcategories: [{ name: "Files" }, { name: "Staplers" }] },
    { name: "Art & Craft", subcategories: [] },
  ]);
  const [, first, second] = lines(csv);
  assert.match(first, /,Office Supplies,Files,/);
  assert.match(second, /,Art & Craft,,/);
  assert.match(first, /EXAMPLE-/);
  assert.match(second, /EXAMPLE-/);
});

test("csvRow quotes commas, quotes and line breaks", () => {
  assert.equal(csvRow(["a,b", 'say "hi"', "x\ny", null, 5]), '"a,b","say ""hi""","x\ny",,5');
});

test("the rows-to-fix file keeps the file's columns and adds the error", () => {
  const csv = buildFailedRowsCsv(
    ["name", "mrp", "salePrice"],
    [
      { row: 2 },
      { row: 3, message: "Sale price can't be more than the MRP", values: ["Pen", "10", "12"] },
      { row: 5, message: "MRP must be a number", values: ["Pad, A4"] },
    ],
  );
  assert.deepEqual(lines(csv), [
    "name,mrp,salePrice,error",
    "Pen,10,12,Row 3: Sale price can't be more than the MRP",
    '"Pad, A4",,,Row 5: MRP must be a number',
  ]);
});

test("re-exporting a rows-to-fix file doesn't stack error columns", () => {
  const csv = buildFailedRowsCsv(["name", "error"], [{ row: 2, message: "still wrong", values: ["Pen", "Row 2: old"] }]);
  assert.deepEqual(lines(csv), ["name,error", "Pen,Row 2: still wrong"]);
});
