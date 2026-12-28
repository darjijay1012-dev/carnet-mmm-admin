import { cutOut, isCutOut, suggestBackgrounds, type Pixels } from "./photo-colours";

/** Pixels of a picture, scaled down so its longest side is at most `max`. */
async function pixelsOf(picture: Blob, max: number): Promise<Pixels> {
  // `from-image`: a phone photo taken sideways is turned the right way first.
  const bitmap = await createImageBitmap(picture, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/** Backgrounds that go with a photo; none when it cannot be read. */
export async function backgroundsFor(picture: Blob): Promise<string[]> {
  try {
    return suggestBackgrounds(await pixelsOf(picture, 96));
  } catch {
    return [];
  }
}

export interface ReadyPicture {
  /** What to upload. */
  file: File;
  /** It stands by itself, without a background. */
  cutOut: boolean;
  colours: string[];
}

/**
 * A picture made ready for the colour header: used as it is when it is cut out
 * already, cut out here when it was taken on a plain background, else left as
 * the photo it is.
 */
export async function readyPicture(file: File): Promise<ReadyPicture> {
  const px = await pixelsOf(file, 1100);
  if (isCutOut(px)) return { file, cutOut: true, colours: suggestBackgrounds(px) };
  const cut = cutOut(px);
  if (!cut) return { file, cutOut: false, colours: suggestBackgrounds(px) };
  const canvas = document.createElement("canvas");
  canvas.width = cut.width;
  canvas.height = cut.height;
  canvas.getContext("2d")!.putImageData(new ImageData(cut.data as ImageDataArray, cut.width, cut.height), 0, 0);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
  if (!blob) return { file, cutOut: false, colours: suggestBackgrounds(px) };
  // Safari cannot write WebP and hands back a PNG: name it for what it is.
  const kind = blob.type === "image/webp" ? "webp" : "png";
  return {
    file: new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-cut.${kind}`, { type: blob.type }),
    cutOut: true,
    colours: suggestBackgrounds(cut),
  };
}
