/**
 * Sizes, lines, colours…: what a product can be chosen in, as the product form
 * edits it. Plain functions, no React, so they can be tested on their own.
 *
 * A group with one value ("A5") is a fact about the product. With two or more
 * the customer chooses, and each combination has its own stock and price.
 */

export interface ChoiceValue {
  value: string;
  /** For colours. */
  hex?: string | null;
  images: string[];
}

/** How the customer picks: buttons, colour dots, a dropdown list, or pictures. */
export type PickStyle = "buttons" | "colors" | "list" | "photos";

export interface ChoiceGroup {
  key: string;
  label: string;
  /** Not set = what suits it: dots for the colour, buttons for the rest. */
  style?: PickStyle | null;
  /** A line of explanation for the customer. */
  note?: string;
  values: ChoiceValue[];
}

/** Something the customer writes, e.g. the name to print. It has no stock of its own. */
export interface TextField {
  key: string;
  label: string;
  note: string;
  required: boolean;
  max: number;
}

export const styleOf = (g: ChoiceGroup): PickStyle => g.style ?? (g.key === "color" ? "colors" : "buttons");

/** The most different items (combinations) one product can have. */
export const MAX_ITEMS = 250;

export type Options = Record<string, string>;

/** Stock of one combination. "" = not sold. `id` is set once it is saved. */
export interface Cell {
  options: Options;
  id?: string;
  stock: string;
}
export type Cells = Record<string, Cell>;

export interface Price {
  mrp: string;
  sale: string;
}

/** What the price depends on: nothing, one group (its key), or everything. */
export type PriceBy = "same" | "each" | (string & {});

export type KindId = "book" | "pen" | "paper" | "art" | "other";

export const KINDS: { id: KindId; title: string; note: string; groups: string[] }[] = [
  { id: "book", title: "Book or register", note: "Long book, register, diary", groups: ["size", "lines", "pages", "color"] },
  { id: "pen", title: "Pen or pencil", note: "Pen, pencil, marker", groups: ["color", "point", "pack"] },
  { id: "paper", title: "Paper or sheets", note: "Ream, drawing sheet, map", groups: ["size", "lines", "pack", "color"] },
  { id: "art", title: "Art and craft", note: "Colours, brushes, clay", groups: ["shades", "size", "color"] },
  { id: "other", title: "Something else", note: "Anything else you sell", groups: ["size", "color", "pack"] },
];

interface GroupInfo {
  label: string;
  /** Said under the heading. */
  help: string;
  /** For the "own" box. */
  example: string;
  suggest: string[] | Partial<Record<KindId, string[]>>;
  /** The kinds of item it makes sense for; none = every kind. */
  kinds?: KindId[];
}

/**
 * Whether something belongs to this kind of item: a book has no tip size, a pen
 * no pages. "Something else" can be anything, so everything is possible there.
 */
export const suits = (it: { kinds?: string[] }, kind: KindId) => kind === "other" || !it.kinds?.length || it.kinds.includes(kind);

const PLAIN_SIZES = ["Small", "Medium", "Large"];

export const GROUPS: Record<string, GroupInfo> = {
  size: {
    label: "Size",
    help: "Which sizes do you sell?",
    kinds: ["book", "paper", "art", "other"],
    example: "e.g. B5",
    suggest: {
      book: ["A4", "A5", "A3", "Long book", "Pocket"],
      paper: ["A4", "A3", "A5", "Legal"],
      art: PLAIN_SIZES,
      other: PLAIN_SIZES,
    },
  },
  lines: {
    label: "Lines",
    help: "What is printed on the pages?",
    kinds: ["book", "paper"],
    example: "e.g. Music",
    suggest: ["Single line", "Double line", "Four line", "Square", "Graph", "Plain"],
  },
  pages: {
    label: "Pages",
    help: "How thick is it?",
    kinds: ["book"],
    example: "e.g. 160 pages",
    suggest: ["72 pages", "92 pages", "140 pages", "188 pages", "200 pages", "1 quire", "2 quire", "3 quire", "4 quire", "5 quire"],
  },
  color: { label: "Colour", help: "Each colour gets its own photos.", example: "e.g. Sky blue", suggest: [] },
  pack: {
    label: "Pack",
    help: "How many come together?",
    example: "e.g. Pack of 12",
    suggest: {
      paper: ["50 sheets", "100 sheets", "500 sheets"],
      pen: ["1 piece", "Pack of 5", "Pack of 10", "Pack of 20"],
      other: ["1 piece", "Pack of 5", "Pack of 10", "Pack of 20"],
    },
  },
  point: { label: "Tip size", help: "How thick does it write?", example: "e.g. 0.6 mm", suggest: ["0.5 mm", "0.7 mm", "1 mm"], kinds: ["pen"] },
  shades: { kinds: ["art", "pen"], label: "Shades", help: "How many colours are in the box?", example: "e.g. 60 shades", suggest: ["12 shades", "18 shades", "24 shades", "36 shades"] },
};

export const COLOURS: { value: string; hex: string }[] = [
  { value: "Red", hex: "#D42B3C" },
  { value: "Blue", hex: "#2B5CD4" },
  { value: "Green", hex: "#117A47" },
  { value: "Yellow", hex: "#FFC62E" },
  { value: "Black", hex: "#1A1A1A" },
  { value: "White", hex: "#FFFFFF" },
  { value: "Pink", hex: "#F28AB2" },
  { value: "Orange", hex: "#F27A1A" },
  { value: "Purple", hex: "#7B4FC9" },
  { value: "Brown", hex: "#7A4B2A" },
  { value: "Grey", hex: "#8A8F9C" },
  { value: "Navy", hex: "#14204A" },
];

export const suggestions = (key: string, kind: KindId): string[] => {
  const s = GROUPS[key]?.suggest ?? [];
  return Array.isArray(s) ? s : (s[kind] ?? s.other ?? Object.values(s)[0] ?? []);
};

/** Most names say what the thing is; the owner can always tap another. */
export function guessKind(name: string): KindId | null {
  const n = ` ${name.toLowerCase()} `;
  if (/pencil|\bpens?\b|marker|highlighter|refill/.test(n)) return "pen";
  if (/book|copy|diar|dair|register|ragister|memo|notepad|\bpad\b/.test(n)) return "book";
  if (/paper|papaer|sheet|ream|chart|\bmap\b|envelope/.test(n)) return "paper";
  if (/crayon|colou?rs?\b|brush|clay|paint|glitter|canvas|\bart\b|craft/.test(n)) return "art";
  return null;
}

/** When the name says nothing, the shelf it is on often does. */
export const kindOfCategory = (category: string): KindId | null =>
  guessKind(category) ?? (/computer|accessor|gift|packag|\bbags?\b/i.test(category) ? "other" : null);

/** Groups with something ticked, in the order the form shows them. */
export const chosen = (groups: ChoiceGroup[]) => groups.filter((g) => g.values.length > 0);

export const hasChoice = (groups: ChoiceGroup[]) => groups.some((g) => g.values.length > 1);

export const combinations = (groups: ChoiceGroup[]): Options[] =>
  chosen(groups).reduce<Options[]>(
    (all, g) => all.flatMap((o) => g.values.map((v) => ({ ...o, [g.key]: v.value }))),
    [{}],
  );

export const cellKey = (options: Options) =>
  Object.keys(options)
    .sort()
    .map((k) => `${k}=${options[k]}`)
    .join("|");

/** "A4 · Single line", leaving out what is the same for all of them. */
export const describe = (groups: ChoiceGroup[], options: Options, { without = [] as string[] } = {}) =>
  chosen(groups)
    .filter((g) => g.values.length > 1 && !without.includes(g.key))
    .map((g) => options[g.key])
    .join(" · ");

/**
 * The stock table: a row for each size / lines…, a column for each colour (one
 * unnamed column when there are not several colours).
 */
export function stockTable(groups: ChoiceGroup[]) {
  const colour = groups.find((g) => g.key === "color" && g.values.length > 1);
  const rows = combinations(colour ? groups.filter((g) => g !== colour) : groups);
  return { rows, columns: colour ? colour.values : [null] };
}

export const cellAt = (cells: Cells, options: Options): Cell => cells[cellKey(options)] ?? { options, stock: "" };

const filled = (c: Cell) => c.stock.trim() !== "";

/** The combinations being sold: those with a stock number, 0 included. */
export const soldCells = (groups: ChoiceGroup[], cells: Cells) =>
  combinations(groups)
    .map((o) => cellAt(cells, o))
    .filter(filled);

export const totalStock = (groups: ChoiceGroup[], cells: Cells) =>
  soldCells(groups, cells).reduce((sum, c) => sum + (Number(c.stock) || 0), 0);

/**
 * Carries stock (and identity) over when the groups change. Ticking a second
 * size keeps what was entered for the first; adding "Pages" to a product
 * already sold in sizes makes today's stock the first page count's; and the
 * stock of a product that had no choices becomes that of the first one.
 */
export function carryStock(
  before: ChoiceGroup[],
  after: ChoiceGroup[],
  cells: Cells,
  plainStock: string,
): { cells: Cells; plainStock: string } {
  if (!hasChoice(after)) {
    const plain = hasChoice(before) ? String(totalStock(before, cells)) : plainStock;
    return { cells, plainStock: plain };
  }
  if (!hasChoice(before)) {
    if (soldCells(after, cells).length || !(Number(plainStock) > 0)) return { cells, plainStock };
    const first = combinations(after)[0];
    return { cells: { ...cells, [cellKey(first)]: { ...cellAt(cells, first), stock: plainStock } }, plainStock };
  }
  const keysOf = (g: ChoiceGroup[]) => chosen(g).map((x) => x.key).sort().join();
  if (keysOf(before) === keysOf(after)) return { cells, plainStock };

  const had = new Set(chosen(before).map((g) => g.key));
  const added = chosen(after).filter((g) => !had.has(g.key));
  const old = soldCells(before, cells);
  const next: Cells = {};
  for (const options of combinations(after)) {
    if (added.some((g) => options[g.key] !== g.values[0].value)) continue;
    const from = old.find((c) => Object.keys(options).every((k) => !had.has(k) || c.options[k] === options[k]));
    if (from) next[cellKey(options)] = { options, id: from.id, stock: from.stock };
  }
  return { cells: next, plainStock };
}

// ── Prices ──────────────────────────────────────────────────────────────────

export const priceKey = (by: PriceBy, options: Options) =>
  by === "same" ? "" : by === "each" ? cellKey(options) : (options[by] ?? "");

export const priceFor = (by: PriceBy, base: Price, prices: Record<string, Price>, options: Options): Price =>
  by === "same" ? base : (prices[priceKey(by, options)] ?? { mrp: "", sale: "" });

/** The lines of the price table for `by`, in order. */
export function priceRows(groups: ChoiceGroup[], cells: Cells, by: PriceBy): { key: string; label: string }[] {
  if (by === "same") return [];
  if (by === "each") {
    return soldCells(groups, cells).map((c) => ({ key: cellKey(c.options), label: describe(groups, c.options) }));
  }
  return (groups.find((g) => g.key === by)?.values ?? []).map((v) => ({ key: v.value, label: v.value }));
}

const samePrice = (a: Price, b: Price) => a.mrp === b.mrp && a.sale === b.sale;

/** Works out how saved prices were meant: all the same, by size, or each its own. */
export function readPrices(
  groups: ChoiceGroup[],
  sold: { options: Options; price: Price }[],
  base: Price,
): { by: PriceBy; base: Price; prices: Record<string, Price> } {
  if (!sold.length || sold.every((s) => samePrice(s.price, sold[0].price))) {
    return { by: "same", base: sold[0]?.price ?? base, prices: {} };
  }
  const tableFor = (by: PriceBy) => {
    const prices: Record<string, Price> = {};
    for (const s of sold) {
      const k = priceKey(by, s.options);
      if (prices[k] && !samePrice(prices[k], s.price)) return null;
      prices[k] = s.price;
    }
    return prices;
  };
  for (const g of groups.filter((x) => x.values.length > 1)) {
    const prices = tableFor(g.key);
    if (prices) return { by: g.key, base, prices };
  }
  return { by: "each", base, prices: tableFor("each") ?? {} };
}

export const percentOff = (p: Price) => {
  const [m, s] = [Number(p.mrp), Number(p.sale)];
  return m > 0 && s > 0 && s < m ? Math.round(((m - s) / m) * 100) : 0;
};

export function priceProblem(p: Price, label = ""): string | null {
  const of = label ? `${label}: ` : "";
  if (!(Number(p.mrp) > 0)) return `${of}enter the MRP`;
  if (!(Number(p.sale) > 0)) return `${of}enter your selling price`;
  if (Number(p.sale) > Number(p.mrp)) return `${of}selling price can't be more than the MRP`;
  return null;
}

/** The first thing to fix in the stock table, in the owner's words, or null. */
export function stockProblem(groups: ChoiceGroup[], cells: Cells): string | null {
  const all = combinations(groups);
  if (all.length > MAX_ITEMS) return `That makes ${all.length} different items. Untick a few so there are ${MAX_ITEMS} or less`;
  const bad = soldCells(groups, cells).find((c) => !/^\d+$/.test(c.stock.trim()));
  if (bad) return `${describe(groups, bad.options)}: stock must be a whole number`;
  const sold = soldCells(groups, cells);
  if (!sold.length) return "Enter how many you have";
  for (const g of groups.filter((x) => x.values.length > 1)) {
    const missing = g.values.find((v) => !sold.some((c) => c.options[g.key] === v.value));
    if (missing) return `Enter how many ${missing.value} you have, or untick it`;
  }
  return null;
}
