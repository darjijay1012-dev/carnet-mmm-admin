"use client";

import { Check, Loader2, Wand2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";

import { useAppLook, useSaveAppLook, type ProductPageLook } from "@/lib/api/app-look";
import { getPaged } from "@/lib/api/client";
import { productPhoto, saveBackdrops, useAdminProducts, type AdminProduct } from "@/lib/api/products";
import { varied } from "@/lib/utils/photo-colours";
import { backgroundsFor } from "@/lib/utils/read-photo";
import { cn } from "@/lib/utils/cn";

import { PhotoStage } from "./looks";

const LOOKS: { id: ProductPageLook; title: string; about: string }[] = [
  { id: "classic", title: "Plain photo", about: "The photo fills the top of the page." },
  { id: "colour", title: "Colour behind the photo", about: "The photo stands on a colour of its own. Everything under it stays the same." },
];

const photosOf = (p?: AdminProduct) => (p ? (p.images.length ? p.images : p.imageUrl ? [p.imageUrl] : []) : []);

/** "Product page": which look it has, and the colours behind the photos. */
export function ProductLook({ canWrite, canEditProducts }: { canWrite: boolean; canEditProducts: boolean }) {
  const look = useAppLook();
  const save = useSaveAppLook();
  const qc = useQueryClient();
  const products = useAdminProducts({ page: 1, limit: 12 });
  const withPhoto = (products.data?.data ?? []).filter((p) => photosOf(p).length);
  const example = withPhoto[0];
  const [progress, setProgress] = useState<{ done: number; all: number } | null>(null);
  /** Products whose photo turned out to have no colour to go by. */
  const [plain, setPlain] = useState<number | null>(null);

  const pick = async (productPage: ProductPageLook) => {
    try {
      await save.mutateAsync({ productPage });
      toast.success("Changed. Customers see it the next time they open the app.");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change it. Try again.");
    }
  };

  /** Goes through every product that has no colour yet and takes one from its photo. */
  const colourAll = async () => {
    setProgress({ done: 0, all: look.data?.withoutColour ?? 0 });
    let coloured = 0;
    try {
      const todo: AdminProduct[] = [];
      for (let page = 1; ; page += 1) {
        const { data, meta } = await getPaged<AdminProduct[]>("/admin/products", { params: { page, limit: 100, sort: "name" } });
        todo.push(...data.filter((p) => !p.backdrop && photosOf(p).length));
        if (page * 100 >= (meta?.total ?? 0)) break;
      }
      setProgress({ done: 0, all: todo.length });
      const used: string[] = [];
      for (let i = 0; i < todo.length; i += 6) {
        const some = todo.slice(i, i + 6);
        const options = await Promise.all(some.map((p) => productPhoto(p.id).then(backgroundsFor, () => [] as string[])));
        const items = some.flatMap((p, k) => {
          const backdrop = varied(options[k], used);
          if (!backdrop) return [];
          used.push(backdrop);
          return [{ id: p.id, backdrop }];
        });
        if (items.length) await saveBackdrops(items);
        coloured += items.length;
        setProgress({ done: Math.min(i + 6, todo.length), all: todo.length });
      }
      setPlain(todo.length - coloured);
      toast.success(coloured ? `Done: ${coloured} products have a colour from their photo.` : "These photos have no clear colour, so the app keeps picking one.");
    } catch (err) {
      toast.error(`${(err as Error).message || "It stopped halfway."} ${coloured} products are done; you can go on later.`);
    } finally {
      setProgress(null);
      void qc.invalidateQueries({ queryKey: ["admin", "products"] });
      void qc.invalidateQueries({ queryKey: ["admin", "app-look"] });
    }
  };

  if (look.isLoading) {
    return (
      <div className="py-16 text-center text-text-secondary text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }
  if (!look.data) {
    return <p className="bg-surface rounded-card shadow-card p-6 text-text-secondary text-sm">This needs the newest version of the server. Everything else works as before.</p>;
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-text-primary font-semibold text-lg mb-3">How should a product&apos;s photo look?</h2>
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl" role="radiogroup" aria-label="Look of the product page">
          {LOOKS.map((l) => {
            const on = look.data.productPage === l.id;
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={!canWrite || save.isPending}
                onClick={() => !on && pick(l.id)}
                className={cn("text-left bg-surface rounded-card shadow-card border-2 p-4 transition-colors disabled:cursor-default", on ? "border-primary" : "border-transparent hover:border-divider")}
              >
                <span className="block rounded-3xl border-[5px] border-primary overflow-hidden max-w-[260px] mx-auto">
                  <PhotoStage photos={photosOf(example)} backdrop={l.id === "colour" ? (example?.backdrop ?? example?.autoBackdrop ?? "#8FE8BF") : null} />
                </span>
                <span className="flex items-center justify-between gap-2 mt-4">
                  <span className="text-text-primary font-semibold text-[17px]">{l.title}</span>
                  {on && (
                    <span className="text-success text-sm font-semibold inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" strokeWidth={3} /> In the app now
                    </span>
                  )}
                </span>
                <span className="block text-text-secondary text-[13px] mt-1">{l.about}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-surface rounded-card shadow-card p-5 sm:p-6 max-w-3xl">
        <h2 className="text-text-primary font-semibold text-lg">The colour behind each product</h2>
        <p className="text-text-secondary text-sm mt-1 leading-relaxed">
          Every product has its own colour behind its photo. The app picks one by itself; to choose it, open the product and look under Photos.
        </p>
        {withPhoto.length > 0 && (
          <div className="flex gap-2.5 mt-4 overflow-x-auto pb-1">
            {withPhoto.slice(0, 8).map((p) => (
              <Link key={p.id} href={`/products/${p.id}`} title={p.name} className="w-20 h-24 flex-shrink-0 rounded-2xl p-2 flex items-center justify-center" style={{ background: p.backdrop ?? p.autoBackdrop }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photosOf(p)[0]} alt={p.name} className="w-full h-full object-cover rounded-xl border-2 border-white -rotate-3" />
              </Link>
            ))}
          </div>
        )}
        {plain !== null && plain > 0 && (
          <p className="text-text-secondary text-[13px] mt-4">
            {plain === 1 ? "One photo has" : `${plain} photos have`} no clear colour, so the app keeps picking one there.
          </p>
        )}
        {canEditProducts && plain === null && look.data.withoutColour > 0 && (
          <div className="mt-4 pt-4 border-t border-divider flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={colourAll}
              disabled={Boolean(progress)}
              className="h-11 px-5 rounded-button bg-primary text-white text-sm font-semibold hover:bg-primary-light disabled:opacity-70 inline-flex items-center gap-2"
            >
              {progress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {progress ? `${progress.done} of ${progress.all}…` : "Take the colours from the photos"}
            </button>
            <p className="text-text-secondary text-[13px] flex-1 min-w-48">
              {progress ? "Keep this page open until it is done." : `For the ${look.data.withoutColour} products where you have not chosen one. You can still change each.`}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
