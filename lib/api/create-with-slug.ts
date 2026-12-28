import { autoSlug } from "../utils/slug";
import { ApiError } from "./client";

/** A 409 about the slug — the auto-derived one is taken, so try the next. */
const isSlugClash = (e: unknown) =>
  e instanceof ApiError &&
  e.status === 409 &&
  (e.field === "slug" || (!e.field && /slug/i.test(e.message)));

/**
 * Creates a record whose slug the admin may not have typed. Older backend
 * builds require a slug, so one derived from the name is always sent; if it is
 * taken, "-2", "-3"… are tried. A slug the admin typed is sent as-is.
 */
export async function createWithSlug<T>(
  draft: { name: string; slug?: string },
  send: (body: { slug: string }) => Promise<T>,
  fallback: string,
): Promise<T> {
  const typed = draft.slug?.trim();
  if (typed) return send({ slug: typed });
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await send({ slug: autoSlug(draft.name, attempt, fallback) });
    } catch (e) {
      if (attempt >= 8 || !isSlugClash(e)) throw e;
    }
  }
}
