/**
 * Choices the shop makes up itself: what it is called, how the customer picks
 * it, and what there is to pick, or something the customer writes. Plain
 * functions, no React, so they can be tested on their own.
 */
import {
  COLOURS,
  GROUPS,
  cellKey,
  suggestions,
  suits,
  type Cells,
  type ChoiceGroup,
  type ChoiceValue,
  type KindId,
  type PickStyle,
  type Price,
  type PriceBy,
  type TextField,
} from "./product-choices.ts";

/** How a choice looks to the customer; "text" is something they write. */
export type OwnStyle = PickStyle | "text";

export const STYLES: { id: OwnStyle; title: string; note: string }[] = [
  { id: "buttons", title: "Buttons", note: "Best for up to 8" },
  { id: "colors", title: "Colours", note: "A colour with its name" },
  { id: "list", title: "Dropdown list", note: "Best for many" },
  { id: "photos", title: "Pictures", note: "They tap a picture" },
  { id: "text", title: "They write it", note: "A name, a message" },
];

/** The most kinds of choice one product can have (products.validation.js). */
export const MAX_GROUPS = 8;
export const MAX_TEXTS = 5;
export const MAX_VALUES = 60;

export interface OwnChoice {
  label: string;
  style: OwnStyle;
  note?: string;
  values: { value: string; hex?: string | null; images?: string[] }[];
  /** For "text" only. */
  required?: boolean;
  max?: number;
}

interface Idea extends OwnChoice {
  /** The kinds of item it makes sense for; none = every kind. */
  kinds?: KindId[];
}

const list = (...values: string[]) => values.map((value) => ({ value }));
const colours = (...names: string[]) => COLOURS.filter((c) => names.includes(c.value));
const upTo = (n: number, name = (i: number) => String(i)) => Array.from({ length: n }, (_, i) => ({ value: name(i + 1) }));

/** Ready to tap, so the usual ones need no typing at all. */
export const IDEAS: Idea[] = [
  { label: "Cover", style: "buttons", kinds: ["book"], values: list("Soft cover", "Hard cover", "Plastic cover") },
  { label: "Binding", style: "buttons", kinds: ["book"], values: list("Spiral", "Stitched", "Pinned", "Glued") },
  { label: "Class", style: "list", kinds: ["book"], values: [...list("Nursery", "KG"), ...upTo(12, (i) => `Class ${i}`)] },
  { label: "Subject", style: "list", kinds: ["book"], values: list("Maths", "Science", "English", "Hindi", "Gujarati", "Social science", "Computer", "Drawing") },
  { label: "Language", style: "buttons", kinds: ["book", "paper"], values: list("English", "Hindi", "Gujarati") },
  { label: "Year", style: "buttons", kinds: ["book"], values: list("2026", "2027", "2028") },
  { label: "Tip type", style: "buttons", kinds: ["pen"], values: list("Fine", "Medium", "Broad", "Chisel") },
  { label: "Ink colour", style: "colors", kinds: ["pen"], values: colours("Blue", "Black", "Red", "Green") },
  { label: "Darkness", style: "buttons", kinds: ["pen"], values: list("HB", "2B", "4B", "6B", "8B", "2H") },
  { label: "Paper thickness", style: "buttons", kinds: ["paper", "book"], values: list("60 GSM", "70 GSM", "75 GSM", "80 GSM", "100 GSM", "300 GSM") },
  { label: "Finish", style: "buttons", kinds: ["paper"], values: list("Matt", "Glossy") },
  { label: "Map type", style: "buttons", kinds: ["paper"], values: list("Political", "Physical", "Outline") },
  { label: "Brush number", style: "list", kinds: ["art"], values: list("0", "1", "2", "3", "4", "5", "6", "8", "10", "12") },
  { label: "Paint type", style: "buttons", kinds: ["art"], values: list("Water", "Poster", "Acrylic", "Oil", "Fabric") },
  { label: "Bottle size", style: "buttons", kinds: ["art", "other"], values: list("15 ml", "30 ml", "50 ml", "100 ml", "500 ml") },
  { label: "Material", style: "buttons", kinds: ["other", "pen"], values: list("Plastic", "Steel", "Wood", "Cloth") },
  { label: "Length", style: "buttons", kinds: ["other"], values: list("15 cm", "30 cm", "60 cm", "1 metre") },
  { label: "Weight", style: "buttons", kinds: ["other", "art"], values: list("50 g", "100 g", "250 g", "500 g", "1 kg") },
  { label: "Design", style: "photos", values: [] },
  { label: "Name to print", style: "text", kinds: ["book", "pen", "other"], note: "We print it exactly like this", values: [], required: true, max: 20 },
  { label: "Message", style: "text", kinds: ["book", "pen", "other"], note: "For a gift, if you like", values: [], required: false, max: 100 },
];

/** Whole lists in one tap, for when there are many. */
export const QUICK_LISTS: { label: string; values: string[] }[] = [
  { label: "1 to 10", values: upTo(10).map((v) => v.value) },
  { label: "Class 1 to 12", values: upTo(12, (i) => `Class ${i}`).map((v) => v.value) },
  { label: "S, M, L, XL", values: ["S", "M", "L", "XL"] },
  { label: "Small, Medium, Large", values: ["Small", "Medium", "Large"] },
  { label: "Yes, No", values: ["Yes", "No"] },
];

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const isOwn = (key: string) => key.startsWith("own");

const ideaOf = (label: string) => IDEAS.find((i) => sameName(i.label, label));

/** What each kind is called in a sentence. */
export const KIND_WORDS: Record<KindId, string> = { book: "a book", pen: "a pen", paper: "paper", art: "art and craft", other: "this" };

/**
 * The choices that still make sense when the item turns out to be another kind,
 * and what does not: "Tip size" goes when a pen becomes a book, and so does the
 * size "Medium". What the shop made up or typed itself always stays.
 */
export function switchKind(groups: ChoiceGroup[], from: KindId, to: KindId): { groups: ChoiceGroup[]; gone: string[] } {
  const gone: string[] = [];
  const kept = groups.flatMap((g) => {
    const rule = isOwn(g.key) ? ideaOf(g.label) : GROUPS[g.key];
    if (rule && !suits(rule, to)) {
      gone.push(g.label);
      return [];
    }
    if (isOwn(g.key) || g.key === "color" || to === "other") return [g];
    const [was, now] = [suggestions(g.key, from), suggestions(g.key, to)];
    const values = g.values.filter((v) => !was.includes(v.value) || now.includes(v.value));
    if (values.length === g.values.length) return [g];
    gone.push(...g.values.filter((v) => !values.includes(v)).map((v) => v.value));
    return values.length ? [{ ...g, values }] : [];
  });
  return gone.length ? { groups: kept, gone } : { groups, gone };
}

/** The next free name inside the product: own_1, own_2… The owner never sees it. */
export function ownKey(used: string[]): string {
  let n = 1;
  while (used.includes(`own_${n}`)) n += 1;
  return `own_${n}`;
}

/** "0, 00, 1" or one on each line, as separate values. */
export const splitValues = (text: string): string[] =>
  text
    .split(/[,;\n\r\t]+/)
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean);

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The name of the nearest usual colour, so a picked one needs no typing. */
export function colourName(hex: string, taken: string[] = []): string {
  const [r, g, b] = rgb(hex);
  const near = COLOURS.map((c) => {
    const [r2, g2, b2] = rgb(c.hex);
    // Weighted roughly as eyes see it.
    return { name: c.value, far: 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2 };
  }).sort((a, c) => a.far - c.far)[0].name;
  if (!taken.some((t) => sameName(t, near))) return near;
  const light = 0.3 * r + 0.59 * g + 0.11 * b > 140 ? "Light" : "Dark";
  const second = `${light} ${near.toLowerCase()}`;
  if (!taken.some((t) => sameName(t, second))) return second;
  let n = 2;
  while (taken.some((t) => sameName(t, `${near} ${n}`))) n += 1;
  return `${near} ${n}`;
}

/** What still has to be done before it can be saved, in the owner's words; null when it is fine. */
export function ownProblem(c: OwnChoice, otherLabels: string[]): string | null {
  if (!c.label.trim()) return "Give it a name, for example Cover";
  if (otherLabels.some((l) => sameName(l, c.label))) return `You already have “${c.label.trim()}”. Give this one another name`;
  if (c.style === "text") return null;
  const values = c.values.filter((v) => v.value.trim() || v.images?.length);
  if (!values.length) return c.style === "photos" ? "Choose at least one picture" : "Add at least one thing to choose";
  if (values.length > MAX_VALUES) return `That is ${values.length}. Keep it to ${MAX_VALUES} or less`;
  if (values.some((v) => !v.value.trim())) return "Give every picture a name";
  const twice = values.find((v, i) => values.findIndex((x) => sameName(x.value, v.value)) !== i);
  if (twice) return `“${twice.value.trim()}” is there twice`;
  if (c.style === "photos") {
    const bare = values.find((v) => !v.images?.length);
    if (bare) return `Add a picture for “${bare.value.trim()}”`;
  }
  return null;
}

export const toGroup = (key: string, c: OwnChoice): ChoiceGroup => ({
  key,
  label: c.label.trim(),
  style: c.style as PickStyle,
  note: c.note?.trim() ?? "",
  values: c.values
    .filter((v) => v.value.trim())
    .map((v): ChoiceValue => ({ value: v.value.trim(), hex: v.hex ?? null, images: v.images ?? [] })),
});

export const toText = (key: string, c: OwnChoice): TextField => ({
  key,
  label: c.label.trim(),
  note: c.note?.trim() ?? "",
  required: c.required ?? true,
  max: c.max ?? 20,
});

/**
 * Renames values ("Hard" → "Hard cover") everywhere they are used, so stock,
 * prices and the ids that carts and orders point at stay with them.
 */
export function renameValues(
  state: { groups: ChoiceGroup[]; cells: Cells; prices: Record<string, Price>; by: PriceBy },
  key: string,
  renames: Record<string, string>,
): { groups: ChoiceGroup[]; cells: Cells; prices: Record<string, Price> } {
  if (!Object.entries(renames).some(([from, to]) => from !== to)) {
    return { groups: state.groups, cells: state.cells, prices: state.prices };
  }
  const now = (value: string) => renames[value] ?? value;
  const moved = new Map<string, string>();
  const cells: Cells = {};
  for (const [was, cell] of Object.entries(state.cells)) {
    const options = key in cell.options ? { ...cell.options, [key]: now(cell.options[key]) } : cell.options;
    const id = cellKey(options);
    moved.set(was, id);
    cells[id] = { ...cell, options };
  }
  const prices = Object.fromEntries(
    Object.entries(state.prices).map(([k, p]) => [state.by === key ? now(k) : state.by === "each" ? (moved.get(k) ?? k) : k, p]),
  );
  return {
    groups: state.groups.map((g) => (g.key === key ? { ...g, values: g.values.map((v) => ({ ...v, value: now(v.value) })) } : g)),
    cells,
    prices,
  };
}
