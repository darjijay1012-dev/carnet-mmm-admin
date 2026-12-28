/**
 * What a photo itself can tell: which background goes with it, whether it is
 * already cut out, and, when it was taken on a plain background, the thing in
 * it without that background. Works on raw pixels, so it can be tested without
 * a browser; `read-photo.ts` gets the pixels.
 */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

// ── colours ─────────────────────────────────────────────────────────────────

const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

export const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** 0 (black) – 1 (white), as the eye sees it. */
const lightness = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const INK = "#14204A";

/** Dark or white, whichever reads best on it. The app decides the same way. */
export const inkOn = (hex: string) => (lightness(hex) > 0.32 ? INK : "#FFFFFF");

export function hslHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

/** A light, lively version of a hue: the kind the app puts behind photos. */
export const soft = (hue: number) => {
  const h = ((hue % 360) + 360) % 360;
  // Each hue looks fresh at another lightness: yellow goes muddy when it is as
  // light as pink has to be, and pink goes dusty when it is as deep as green.
  if (h >= 35 && h < 70) return hslHex(h, 1, 0.73);
  if (h >= 70 && h < 195) return hslHex(h, 0.68, 0.74);
  return h >= 195 && h < 290 ? hslHex(h, 0.95, 0.83) : hslHex(h, 0.95, 0.85);
};

export const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export const hueOf = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
};

const BINS = 24;

/**
 * Up to three backgrounds that go with the photo, best first: one in its main
 * colour, one in its second, and the opposite of the main one, which makes it
 * stand out. Empty when the photo has no colour to go by.
 */
export function suggestBackgrounds({ data }: Pixels): string[] {
  const weight = new Array<number>(BINS).fill(0);
  const sin = new Array<number>(BINS).fill(0);
  const cos = new Array<number>(BINS).fill(0);
  let looked = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    looked += 1;
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
    const l = (max + min) / 2;
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
    // Paper, tables and shadows are not what the thing looks like.
    if (s < 0.3 || l < 0.13 || l > 0.92) continue;
    const h = hueOf(`#${toHex(data[i])}${toHex(data[i + 1])}${toHex(data[i + 2])}`);
    const w = s * (1 - Math.abs(2 * l - 1));
    const bin = Math.floor((h / 360) * BINS) % BINS;
    weight[bin] += w;
    sin[bin] += w * Math.sin((h * Math.PI) / 180);
    cos[bin] += w * Math.cos((h * Math.PI) / 180);
  }
  const best = weight.indexOf(Math.max(...weight));
  // A speck of colour on a grey photo says nothing about it.
  if (weight[best] <= looked * 0.004) return [];
  const hue = (bin: number) => (Math.atan2(sin[bin], cos[bin]) * 180) / Math.PI;
  const main = hue(best);
  let second = -1;
  weight.forEach((w, i) => {
    if (w > weight[best] * 0.15 && hueGap(hue(i), main) > 50 && (second < 0 || w > weight[second])) second = i;
  });
  const hues = [main, ...(second < 0 ? [] : [hue(second)]), main + 180];
  return hues.filter((h, i) => hues.findIndex((x) => hueGap(x, h) < 25) === i).map(soft);
}

/** For many products in a row: of what suits each photo, the one least like its neighbours'. */
export function varied(options: string[], before: string[]): string | null {
  if (!options.length) return null;
  const near = before.slice(-2).map(hueOf);
  const far = (hex: string) => Math.min(180, ...near.map((h) => hueGap(h, hueOf(hex))));
  return options.find((o) => far(o) > 40) ?? options.reduce((a, b) => (far(b) > far(a) ? b : a));
}

// ── cutting out ─────────────────────────────────────────────────────────────

/** Whether the picture already has a see-through background. */
export function isCutOut({ data, width, height }: Pixels): boolean {
  let clear = 0;
  let edge = 0;
  const look = (x: number, y: number) => {
    edge += 1;
    if (data[(y * width + x) * 4 + 3] < 32) clear += 1;
  };
  for (let x = 0; x < width; x += 1) [0, height - 1].forEach((y) => look(x, y));
  for (let y = 0; y < height; y += 1) [0, width - 1].forEach((x) => look(x, y));
  return clear > edge * 0.4;
}

const median = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1];

/**
 * The thing in the photo without its background, cropped to it. Null when the
 * background is not one plain colour: a bad cut looks worse than an honest
 * photo, so then the caller keeps the photo as it is.
 */
export function cutOut(px: Pixels): Pixels | null {
  const { data, width: w, height: h } = px;
  const edge: number[] = [];
  for (let x = 0; x < w; x += 1) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 1) edge.push(y * w, y * w + w - 1);
  const bg = [0, 1, 2].map((c) => median(edge.map((i) => data[i * 4 + c])));
  const off = (i: number) => Math.hypot(data[i * 4] - bg[0], data[i * 4 + 1] - bg[1], data[i * 4 + 2] - bg[2]);
  const step = (a: number, b: number) =>
    Math.hypot(data[a * 4] - data[b * 4], data[a * 4 + 1] - data[b * 4 + 1], data[a * 4 + 2] - data[b * 4 + 2]);

  const NEAR = 34; // the background itself
  const SHADE = 95; // its shadows, reached only in small steps
  // Things may touch the edge (a bag cut by the frame), but most of it is table.
  if (edge.filter((i) => off(i) < NEAR * 1.6).length < edge.length * 0.6) return null;

  // Spread in from the edges over everything that looks like the background.
  const gone = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let [head, tail] = [0, 0];
  for (const i of edge) {
    if (!gone[i] && off(i) < NEAR * 1.6) {
      gone[i] = 1;
      queue[tail] = i;
      tail += 1;
    }
  }
  while (head < tail) {
    const i = queue[head];
    head += 1;
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= w * h || gone[j]) continue;
      const d = off(j);
      if (d < NEAR || (d < SHADE && step(i, j) < 9)) {
        gone[j] = 1;
        queue[tail] = j;
        tail += 1;
      }
    }
  }
  const share = tail / (w * h);
  if (share < 0.08 || share > 0.97) return null;

  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let i = 0; i < gone.length; i += 1) {
    if (gone[i]) continue;
    const [x, y] = [i % w, Math.floor(i / w)];
    // A lone speck does not count as part of it.
    if (gone[i - 1] && gone[i + 1]) continue;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  if (x1 <= x0 || y1 <= y0) return null;
  const [cw, ch] = [x1 - x0 + 1, y1 - y0 + 1];
  const out = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const i = (y + y0) * w + x + x0;
      const o = (y * cw + x) * 4;
      out.set(data.subarray(i * 4, i * 4 + 3), o);
      if (gone[i]) continue;
      // Soft edge: the more of its neighbours are gone, the fainter.
      let kept = 0;
      let around = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const [nx, ny] = [x + x0 + dx, y + y0 + dy];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          around += 1;
          if (!gone[ny * w + nx]) kept += 1;
        }
      }
      out[o + 3] = Math.round(data[i * 4 + 3] * Math.min(1, (kept / around) * 1.15));
    }
  }
  return { data: out, width: cw, height: ch };
}
