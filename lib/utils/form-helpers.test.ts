import { test } from "node:test";
import assert from "node:assert/strict";

import { autoSlug, slugify } from "./slug.ts";
import { localDayBound } from "./date.ts";

test("slugify matches the backend's rules", () => {
  assert.equal(slugify("School Stationery & Art"), "school-stationery-and-art");
  assert.equal(slugify("  Café  Crème  "), "cafe-creme");
  assert.equal(slugify("A4 Notebook (200 pages)"), "a4-notebook-200-pages");
  assert.equal(slugify("---"), "");
});

test("autoSlug numbers retries and never returns an empty slug", () => {
  assert.equal(autoSlug("Notebooks"), "notebooks");
  assert.equal(autoSlug("Notebooks", 2), "notebooks-2");
  assert.match(autoSlug("नोटबुक", 1, "category"), /^category-[a-z0-9]+$/);
});

test("localDayBound spans the whole local day", () => {
  const start = new Date(localDayBound("2026-03-05", false)!);
  const end = new Date(localDayBound("2026-03-05", true)!);
  assert.equal(start.getDate(), 5);
  assert.equal(start.getHours(), 0);
  assert.equal(end.getDate(), 5);
  assert.equal(end.getHours(), 23);
  assert.equal(end.getMinutes(), 59);
  assert.equal(localDayBound("", true), undefined);
  assert.equal(localDayBound("not-a-date", true), undefined);
});
