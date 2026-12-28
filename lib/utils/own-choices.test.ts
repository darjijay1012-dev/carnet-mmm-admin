import assert from "node:assert/strict";
import { test } from "node:test";

import { GROUPS, KINDS, cellKey, guessKind, kindOfCategory, priceFor, soldCells, stockProblem, suits, type Cells, type ChoiceGroup } from "./product-choices.ts";
import { IDEAS, colourName, ownKey, ownProblem, renameValues, splitValues, switchKind, toGroup, toText } from "./own-choices.ts";

const group = (key: string, ...values: string[]): ChoiceGroup => ({ key, label: key, values: values.map((value) => ({ value, images: [] })) });

test("many values can be typed or pasted at once", () => {
  assert.deepEqual(splitValues("0, 00,1 ; 2\n3\r\n\n 4 "), ["0", "00", "1", "2", "3", "4"]);
  assert.deepEqual(splitValues("Hard cover"), ["Hard cover"]);
  assert.deepEqual(splitValues(" , "), []);
});

test("every new choice gets its own place in the product", () => {
  assert.equal(ownKey([]), "own_1");
  assert.equal(ownKey(["size", "own_1", "own_3"]), "own_2");
});

test("a picked colour names itself, and never the same twice", () => {
  assert.equal(colourName("#D42B3C"), "Red");
  assert.equal(colourName("#0A3FBF"), "Blue");
  assert.equal(colourName("#0A3FBF", ["Blue"]), "Dark blue");
  assert.equal(colourName("#0A3FBF", ["blue", "Dark blue"]), "Blue 2");
});

test("says what is missing in plain words, and nothing when it is fine", () => {
  const c = { label: "Cover", style: "buttons" as const, values: [{ value: "Soft" }, { value: "Hard" }] };
  assert.equal(ownProblem(c, ["Size"]), null);
  assert.match(ownProblem({ ...c, label: " " }, [])!, /name/);
  assert.match(ownProblem({ ...c, label: "size " }, ["Size"])!, /already have/);
  assert.match(ownProblem({ ...c, values: [{ value: " " }] }, [])!, /at least one/);
  assert.match(ownProblem({ ...c, values: [{ value: "Soft" }, { value: "soft" }] }, [])!, /twice/);
  assert.match(ownProblem({ ...c, style: "photos" }, [])!, /picture for “Soft”/);
  assert.equal(ownProblem({ label: "Name to print", style: "text", values: [] }, []), null);
});

test("every idea can be used just as it is, or only needs pictures", () => {
  for (const idea of IDEAS) {
    const problem = ownProblem(idea, []);
    assert.equal(problem, idea.style === "photos" ? "Choose at least one picture" : null, idea.label);
    if (idea.style === "colors") assert.ok(idea.values.every((v) => v.hex), idea.label);
  }
  assert.equal(new Set(IDEAS.map((i) => i.label.toLowerCase())).size, IDEAS.length);
  assert.deepEqual(toText("own_1", IDEAS.find((i) => i.label === "Message")!), { key: "own_1", label: "Message", note: "For a gift, if you like", required: false, max: 100 });
  assert.deepEqual(toGroup("own_2", { label: " Cover ", style: "list", values: [{ value: " Soft " }, { value: "" }] }), {
    key: "own_2", label: "Cover", style: "list", note: "", values: [{ value: "Soft", hex: null, images: [] }],
  });
});

test("each kind of item is offered only what belongs to it", () => {
  const offered = (kind: "book" | "pen" | "paper" | "art" | "other") =>
    [...Object.values(GROUPS), ...IDEAS].filter((i) => suits(i, kind)).map((i) => i.label);
  for (const wrong of ["Tip size", "Tip type", "Shades", "Ink colour", "Darkness", "Brush number", "Paint type", "Bottle size", "Finish", "Map type"]) {
    assert.ok(!offered("book").includes(wrong), `${wrong} for a book`);
  }
  for (const wrong of ["Size", "Lines", "Pages", "Cover", "Binding", "Class", "Subject", "Brush number"]) assert.ok(!offered("pen").includes(wrong), `${wrong} for a pen`);
  for (const wrong of ["Pages", "Tip size", "Binding", "Class", "Shades", "Name to print"]) assert.ok(!offered("paper").includes(wrong), `${wrong} for paper`);
  for (const wrong of ["Lines", "Pages", "Tip size", "Cover", "Subject"]) assert.ok(!offered("art").includes(wrong), `${wrong} for art`);
  assert.equal(offered("other").length, Object.keys(GROUPS).length + IDEAS.length);
  // And what a kind starts with always suits it.
  for (const k of KINDS) for (const key of k.groups) assert.ok(suits(GROUPS[key], k.id), `${key} for ${k.id}`);
});

test("a pen that turns out to be a book loses its tip size, not what the shop made", () => {
  const own = (label: string, ...values: string[]): ChoiceGroup => ({ ...group("own_1", ...values), label });
  const pen = [group("color", "Red", "Blue"), { ...group("point", "0.7 mm"), label: "Tip size" }, group("pack", "Pack of 5"), own("Ribbon", "Gold")];
  const book = switchKind(pen, "pen", "book");
  assert.deepEqual(book.groups.map((g) => g.key), ["color", "pack", "own_1"]);
  assert.deepEqual(book.gone, ["Tip size"]);
  assert.deepEqual(switchKind([{ ...own("Ink colour", "Blue") }], "pen", "book").gone, ["Ink colour"]);

  // Sizes of the other kind go, those of both and typed ones stay.
  const sizes = switchKind([group("size", "A4", "Pocket", "B6")], "book", "paper");
  assert.deepEqual([sizes.groups[0].values.map((v) => v.value), sizes.gone], [["A4", "B6"], ["Pocket"]]);
  assert.deepEqual(switchKind([group("size", "A4")], "book", "art"), { groups: [], gone: ["A4"] });
  assert.equal(switchKind(pen, "pen", "other").groups, pen, "anything can be something else");
});

test("the category helps when the name does not", () => {
  assert.equal(guessKind("Royal Classic"), null);
  assert.deepEqual(["Books & Diaries", "Paper Products", "Art & Craft", "Computer Accessories", "School Stationery"].map(kindOfCategory), ["book", "paper", "art", "other", null]);
});

test("renaming keeps the stock, the price and the saved id with it", () => {
  const groups = [group("size", "A4", "A5"), group("own_1", "Soft", "Hard")];
  const cells: Cells = {};
  for (const [size, own_1, stock] of [["A4", "Soft", "5"], ["A4", "Hard", "2"], ["A5", "Hard", "7"]]) {
    const options = { size, own_1 };
    cells[cellKey(options)] = { options, stock, id: `${size}${own_1}` };
  }
  const prices = { Soft: { mrp: "100", sale: "80" }, Hard: { mrp: "150", sale: "120" } };
  // Swapped, which must not run into each other.
  const next = renameValues({ groups, cells, prices, by: "own_1" }, "own_1", { Soft: "Hard", Hard: "Soft" });
  assert.deepEqual(next.groups[1].values.map((v) => v.value), ["Hard", "Soft"]);
  assert.deepEqual(soldCells(next.groups, next.cells).map((c) => [c.id, c.options.own_1, c.stock]), [["A4Soft", "Hard", "5"], ["A4Hard", "Soft", "2"], ["A5Hard", "Soft", "7"]]);
  assert.equal(priceFor("own_1", { mrp: "", sale: "" }, next.prices, { size: "A4", own_1: "Hard" }).sale, "80");

  const each = Object.fromEntries(Object.keys(cells).map((k, i) => [k, { mrp: "200", sale: String(i) }]));
  const renamed = renameValues({ groups, cells, prices: each, by: "each" }, "own_1", { Hard: "Hard cover" });
  assert.equal(renamed.prices[cellKey({ size: "A5", own_1: "Hard cover" })].sale, "2");
  assert.equal(stockProblem(renamed.groups, renamed.cells), null);
  assert.equal(renameValues({ groups, cells, prices, by: "same" }, "own_1", { Hard: "Hard" }).cells, cells);
});
