import assert from "node:assert/strict";
import { test } from "node:test";

import { cutOut, hueGap, hueOf, inkOn, isCutOut, soft, suggestBackgrounds, varied, type Pixels } from "./photo-colours.ts";
import { scallopPath, wavyPath } from "./shapes.ts";

type Rgb = [number, number, number];
/** A picture painted pixel by pixel. */
const paint = (width: number, height: number, at: (x: number, y: number) => Rgb | [number, number, number, number]): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.set([...at(x, y), 255].slice(0, 4), (y * width + x) * 4);
  return { data, width, height };
};
const inside = (x: number, y: number) => x >= 30 && x < 70 && y >= 20 && y < 80;

test("a background is suggested in the photo's own colours", () => {
  // A teal book with a pink corner on a white table.
  const book = paint(100, 100, (x, y) => (!inside(x, y) ? [240, 240, 238] : x > 50 && y > 50 ? [226, 40, 110] : [20, 160, 170]));
  const [main, second, opposite] = suggestBackgrounds(book);
  assert.ok(hueGap(hueOf(main), 184) < 12, main);
  assert.ok(hueGap(hueOf(second), 337) < 12, second);
  assert.ok(hueGap(hueOf(opposite), 4) < 12 || opposite === undefined, opposite);
  // Always light enough for the dark words on it.
  for (let h = 0; h < 360; h += 10) assert.equal(inkOn(soft(h)), "#14204A", String(h));
});

test("a photo without colour suggests nothing", () => {
  assert.deepEqual(suggestBackgrounds(paint(40, 40, (x) => [x * 4, x * 4, x * 4])), []);
  assert.deepEqual(suggestBackgrounds(paint(40, 40, () => [0, 0, 0, 0])), []);
});

test("neighbours do not end up in the same colour", () => {
  const [red, green, blue] = [soft(0), soft(120), soft(220)];
  assert.equal(varied([red, green], []), red);
  assert.equal(varied([red, green], [red]), green);
  assert.equal(varied([red, green, blue], [green, red]), blue);
  assert.equal(varied([red], [red]), red);
  assert.equal(varied([], [red]), null);
});

test("words are dark on light colours and white on dark ones", () => {
  assert.deepEqual(["#FFC62E", "#8FE8BF", "#FFFFFF"].map(inkOn), ["#14204A", "#14204A", "#14204A"]);
  assert.deepEqual(["#14204A", "#B3202A", "#0B6B4F"].map(inkOn), ["#FFFFFF", "#FFFFFF", "#FFFFFF"]);
});

test("a thing on a plain table is cut out, its shadow too", () => {
  const photo = paint(100, 100, (x, y) => {
    if (inside(x, y)) return [30, 40, 90];
    // A soft shadow to the right of it.
    const shade = x >= 70 && x < 90 && y > 30 && y < 80 ? (90 - x) * 2.4 : 0;
    return [235 - shade, 236 - shade, 233 - shade];
  });
  assert.equal(isCutOut(photo), false);
  const cut = cutOut(photo)!;
  assert.deepEqual([cut.width, cut.height], [40, 60]);
  assert.equal(cut.data[(30 * 40 + 20) * 4 + 3], 255);
  assert.ok(cut.data[3] < 255, "a soft corner");
});

test("white pages inside the thing stay", () => {
  const photo = paint(100, 100, (x, y) => (!inside(x, y) ? [240, 240, 240] : x > 40 && x < 60 && y > 40 && y < 60 ? [240, 240, 240] : [180, 30, 30]));
  const cut = cutOut(photo)!;
  assert.equal(cut.data[(30 * 40 + 20) * 4 + 3], 255);
});

test("a busy background is left alone", () => {
  assert.equal(cutOut(paint(100, 100, (x, y) => [(x * 53) % 256, (y * 91) % 256, ((x + y) * 37) % 256])), null);
  // And so is a photo filled by the thing.
  assert.equal(cutOut(paint(100, 100, () => [30, 40, 90])), null);
});

test("a picture that is cut out already is recognised", () => {
  assert.equal(isCutOut(paint(60, 60, (x, y) => (x > 20 && x < 40 && y > 20 ? [10, 10, 10, 255] : [0, 0, 0, 0]))), true);
});

test("the shapes stay inside their box", () => {
  for (const [waves, depth] of [[12, 0.045], [8, 0.12]]) {
    const all = wavyPath(100, waves, depth).match(/-?[\d.]+/g)!.map(Number);
    assert.ok(Math.min(...all) >= 0 && Math.max(...all) <= 100);
  }
  assert.match(scallopPath(340, 100), /^M0 0H340V91(q-17 18 -34 0){10}Z$/);
});
