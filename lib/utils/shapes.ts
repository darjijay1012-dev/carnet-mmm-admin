/**
 * The soft shapes of the app's colourful look, as SVG paths. The app draws the
 * same ones (lib/core/widgets/soft_shapes.dart): keep the numbers in step, so
 * the previews here are what the customer sees.
 */

const n2 = (n: number) => Math.round(n * 100) / 100;

/** A round shape with a wavy edge in a `size` × `size` box: a cookie, a star. */
export function wavyPath(size: number, waves: number, depth: number): string {
  const c = size / 2;
  const base = c / (1 + depth);
  const steps = waves * 12;
  const points: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const r = base * (1 + depth * Math.cos(waves * (a + Math.PI / 2)));
    points.push(`${n2(c + r * Math.cos(a))} ${n2(c + r * Math.sin(a))}`);
  }
  return `M${points.join("L")}Z`;
}

/** What each of them is: how many waves, and how deep. */
export const COOKIE = { waves: 12, depth: 0.045 };
export const STAR = { waves: 8, depth: 0.12 };

/** A filled block whose bottom edge is a row of scallops of about `wide`. */
export function scallopPath(width: number, height: number, wide = 34, deep = 9): string {
  const count = Math.max(1, Math.round(width / wide));
  const w = width / count;
  let d = `M0 0H${n2(width)}V${n2(height - deep)}`;
  for (let i = 0; i < count; i += 1) d += `q${n2(-w / 2)} ${n2(deep * 2)} ${n2(-w)} 0`;
  return `${d}Z`;
}
