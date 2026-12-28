"use client";

import { ChevronDown, ImageIcon, Loader2, Scissors } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import { useCreateBanner, useUpdateBanner, type AdminBanner, type HeaderLook } from "@/lib/api/banners";
import { ACCEPTED_IMAGE_TYPES, imageFileProblem, uploadImage } from "@/lib/api/uploads";
import { readyPicture } from "@/lib/utils/read-photo";
import { cn } from "@/lib/utils/cn";

import { ColourPick, READY } from "./colour-pick";
import { HeaderPreview } from "./looks";
import { OpensSelect, endOfDay, startOfDay, toDateInput } from "./opens";

const TITLE_MAX = 40;

const NEW_LOOK: HeaderLook = { background: "#FFC62E", shape: "#FFFFFF", star: "#FF8F6B", button: null, picture: "cutout" };

/** On top of the light ones: strong colours, for a festival. */
const BACKGROUNDS = [
  ...READY,
  { hex: "#14204A", name: "Navy" },
  { hex: "#B3202A", name: "Red" },
  { hex: "#0B6B4F", name: "Green" },
];

const box =
  "bg-surface-variant border border-divider rounded-input h-12 px-3.5 text-[15px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
const lab = "block text-text-primary text-sm font-medium mb-1.5";

/**
 * Makes the colour header: a picture, the words, the button and the colours,
 * with the phone beside it showing every change at once.
 */
export function HeaderEditor({ editing, onClose }: { editing: AdminBanner | null; onClose: () => void }) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [button, setButton] = useState(editing ? (editing.ctaText ?? "") : "Shop now");
  const [opens, setOpens] = useState(editing?.ctaUrl || "/products");
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? null);
  const [look, setLook] = useState<HeaderLook>({ ...NEW_LOOK, ...editing?.look });
  const [fromPhoto, setFromPhoto] = useState<string[]>([]);
  // Both ways the chosen picture can stand, so changing one's mind is free.
  const [ways, setWays] = useState<{ cutout: string | null; photo: string } | null>(null);
  const [working, setWorking] = useState<"" | "cut" | "send">("");
  const [always, setAlways] = useState(editing ? Boolean(editing.isDefault) : true);
  const [startsAt, setStartsAt] = useState(toDateInput(editing?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toDateInput(editing?.expiresAt));
  const [more, setMore] = useState(false);
  const [error, setError] = useState<{ field: "title" | "dates"; text: string } | null>(null);

  const create = useCreateBanner();
  const update = useUpdateBanner(editing?.id ?? "");
  const busy = create.isPending || update.isPending;

  const change = (part: Partial<HeaderLook>) => setLook((l) => ({ ...l, ...part }));

  const choose = async (file: File) => {
    const problem = imageFileProblem(file);
    if (problem) return void toast.error(problem);
    setWorking("cut");
    try {
      const ready = await readyPicture(file);
      setWorking("send");
      // The original is kept as the other way to show it.
      const [main, original] = await Promise.all([
        uploadImage(ready.file, "banner"),
        ready.cutOut && ready.file !== file ? uploadImage(file, "banner") : null,
      ]);
      const cutout = ready.cutOut ? main.url : null;
      setWays({ cutout, photo: original?.url ?? main.url });
      setImageUrl(main.url);
      setFromPhoto(ready.colours);
      change({ picture: ready.cutOut ? "cutout" : "photo" });
    } catch (err) {
      toast.error((err as Error).message || "Couldn't use that picture. Try another one.");
    } finally {
      setWorking("");
    }
  };

  const stand = (picture: HeaderLook["picture"]) => {
    change({ picture });
    if (ways) setImageUrl(picture === "cutout" ? (ways.cutout ?? ways.photo) : ways.photo);
  };

  const save = async () => {
    if (!title.trim()) return setError({ field: "title", text: "Write the heading" });
    if (!always && !startsAt && !expiresAt) return setError({ field: "dates", text: "Pick the days, or choose Always" });
    if (!always && startsAt && expiresAt && expiresAt < startsAt) return setError({ field: "dates", text: "The end is before the start" });
    const draft = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      ctaText: button.trim() || null,
      ctaUrl: opens || null,
      imageUrl,
      placement: "home_hero" as const,
      layout: "header" as const,
      look,
      isDefault: always,
      startsAt: !always && startsAt ? startOfDay(startsAt) : null,
      expiresAt: !always && expiresAt ? endOfDay(expiresAt) : null,
    };
    try {
      if (editing) await update.mutateAsync(draft);
      else await create.mutateAsync({ ...draft, active: true });
      toast.success("Saved. It is in the app within a minute.");
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    setError(null);
    set(v);
  };

  return (
    <ModalWrapper
      open
      onClose={onClose}
      keepOpen
      title={editing ? "Change the colour header" : "Make a colour header"}
      width="max-w-5xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-5 hover:bg-surface-variant">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy || Boolean(working)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-6 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 lg:gap-8">
        <div className="lg:order-2">
          <div className="lg:sticky lg:top-0 max-w-[320px] mx-auto">
            <p className="text-text-secondary text-[13px] mb-2">How customers will see it</p>
            <div className="rounded-[28px] border-[6px] border-primary overflow-hidden shadow-card-md">
              <HeaderPreview words={{ title, subtitle, button, imageUrl }} look={look} />
            </div>
          </div>
        </div>

        <div className="space-y-7 min-w-0">
          <section>
            <h3 className={lab}>Picture</h3>
            <label
              className={cn(
                "flex items-center gap-4 border-2 border-dashed border-divider rounded-card p-3 cursor-pointer hover:border-primary transition-colors",
                working && "pointer-events-none",
              )}
            >
              <input
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void choose(f);
                  e.target.value = "";
                }}
              />
              <span className="w-16 h-16 rounded-input bg-surface-variant flex items-center justify-center overflow-hidden flex-shrink-0">
                {working ? (
                  <Loader2 className="w-6 h-6 animate-spin text-accent" />
                ) : imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl} alt="" className="w-full h-full object-contain" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-text-tertiary" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-text-primary text-[15px] font-medium">
                  {working === "cut" ? "Cutting it out…" : working === "send" ? "Uploading…" : imageUrl ? "Choose another picture" : "Choose a picture"}
                </span>
                <span className="block text-text-secondary text-[13px] mt-0.5">
                  One product on a plain table or wall works best: we cut it out for you.
                </span>
              </span>
            </label>
            {imageUrl && !working && (
              <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="How the picture stands">
                {(["cutout", "photo"] as const).map((way) => (
                  <button
                    key={way}
                    type="button"
                    role="radio"
                    aria-checked={look.picture === way}
                    disabled={way === "cutout" && ways !== null && !ways.cutout}
                    onClick={() => stand(way)}
                    className={cn(
                      "h-11 px-4 rounded-button border-2 text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50",
                      look.picture === way ? "bg-primary border-primary text-white" : "border-divider text-text-primary hover:border-text-tertiary",
                    )}
                  >
                    {way === "cutout" ? <Scissors className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                    {way === "cutout" ? "Cut out" : "As a photo"}
                  </button>
                ))}
                <button type="button" onClick={() => { setImageUrl(null); setWays(null); setFromPhoto([]); }} className="h-11 px-2 text-sm font-medium text-error hover:underline">
                  Remove
                </button>
              </div>
            )}
            {ways && !ways.cutout && !working && (
              <p className="text-text-secondary text-[13px] mt-2">
                The background of this photo isn&apos;t one plain colour, so it can&apos;t be cut out. It looks good as a photo.
              </p>
            )}
          </section>

          <section className="space-y-4">
            <div>
              <label htmlFor="header-title" className={lab}>Heading</label>
              <input id="header-title" value={title} maxLength={TITLE_MAX} placeholder="Merry Christmas" onChange={(e) => touch(setTitle)(e.target.value)} className={cn(box, error?.field === "title" && "border-error")} />
              {error?.field === "title" && <p role="alert" className="text-error text-sm mt-1.5">{error.text}</p>}
            </div>
            <div>
              <label htmlFor="header-sub" className={lab}>Second line <span className="text-text-tertiary font-normal">(optional)</span></label>
              <input id="header-sub" value={subtitle} maxLength={60} placeholder="Perfect for gifting" onChange={(e) => setSubtitle(e.target.value)} className={box} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="header-button" className={lab}>Words on the button</label>
                <input id="header-button" value={button} maxLength={18} placeholder="No button" onChange={(e) => setButton(e.target.value)} className={box} />
              </div>
              <div>
                <label htmlFor="header-opens" className={lab}>What opens when they tap it?</label>
                <OpensSelect id="header-opens" value={opens} onChange={setOpens} className={box} />
              </div>
            </div>
          </section>

          <section>
            <h3 className={lab}>Background</h3>
            <ColourPick label="Background" value={look.background} onChange={(hex) => hex && change({ background: hex })} fromPhoto={fromPhoto} ready={BACKGROUNDS} />
            <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="mt-3 h-11 text-primary text-sm font-medium inline-flex items-center gap-1.5 hover:underline">
              <ChevronDown className={cn("w-4 h-4 transition-transform", more && "rotate-180")} /> Other colours
            </button>
            {more && (
              <div className="mt-2 space-y-5 rounded-card bg-surface-variant/60 p-4">
                <div>
                  <p className={lab}>Button</p>
                  <ColourPick label="Button" value={look.button} onChange={(hex) => change({ button: hex })} auto="By itself" ready={[{ hex: "#14204A", name: "Navy" }, { hex: "#FFFFFF", name: "White" }, { hex: "#B3202A", name: "Red" }, { hex: "#0B6B4F", name: "Green" }]} />
                </div>
                <div>
                  <p className={lab}>Shape behind the picture</p>
                  <ColourPick label="Shape behind the picture" value={look.shape} onChange={(hex) => hex && change({ shape: hex })} ready={[{ hex: "#FFFFFF", name: "White" }, { hex: "#FFF1C8", name: "Cream" }, ...READY.slice(0, 5)]} />
                </div>
                <div>
                  <label className="flex items-center justify-between min-h-11 cursor-pointer">
                    <span className="text-text-primary text-sm font-medium">Little star beside the picture</span>
                    <Switch checked={look.star !== null} onChange={(on) => change({ star: on ? "#FF8F6B" : null })} label="Little star beside the picture" />
                  </label>
                  {look.star !== null && (
                    <div className="mt-2">
                      <ColourPick label="Star" value={look.star} onChange={(hex) => hex && change({ star: hex })} ready={[{ hex: "#FF8F6B", name: "Coral" }, { hex: "#FFC62E", name: "Yellow" }, { hex: "#14204A", name: "Navy" }, { hex: "#8FE8BF", name: "Mint" }]} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          <section>
            <h3 className={lab}>When?</h3>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="When it is shown">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  role="radio"
                  aria-checked={always === v}
                  onClick={() => touch(setAlways)(v)}
                  className={cn("h-11 px-4 rounded-button border-2 text-sm font-medium", always === v ? "bg-primary border-primary text-white" : "border-divider text-text-primary hover:border-text-tertiary")}
                >
                  {v ? "Always" : "Only some days"}
                </button>
              ))}
            </div>
            {always ? (
              <p className="text-text-secondary text-[13px] mt-2">This becomes your usual one. A banner with dates takes its place on those days, then this one comes back.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 mt-3">
                <div>
                  <label htmlFor="header-from" className={lab}>From</label>
                  <input id="header-from" type="date" value={startsAt} onChange={(e) => touch(setStartsAt)(e.target.value)} className={box} />
                </div>
                <div>
                  <label htmlFor="header-to" className={lab}>Until (that day too)</label>
                  <input id="header-to" type="date" value={expiresAt} onChange={(e) => touch(setExpiresAt)(e.target.value)} className={box} />
                </div>
              </div>
            )}
            {error?.field === "dates" && <p role="alert" className="text-error text-sm mt-2">{error.text}</p>}
          </section>
        </div>
      </div>
    </ModalWrapper>
  );
}
