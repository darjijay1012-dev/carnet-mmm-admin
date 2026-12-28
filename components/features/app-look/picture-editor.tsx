"use client";

import { Image as ImageIcon, Loader2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import { useCreateBanner, useUpdateBanner, type AdminBanner, type BannerDraft, type BannerPlacement } from "@/lib/api/banners";
import { uploadImage } from "@/lib/api/uploads";

import { OpensSelect, endOfDay, startOfDay, toDateInput } from "./opens";

/** The app shows the top of the home page; the others are kept for later. */
export const PLACEMENT_LABEL: Record<BannerPlacement, string> = {
  home_hero: "Top of the home page",
  home_promo: "Home page tiles (not in the app yet)",
  offers: "Offers page (not in the app yet)",
  category_feature: "Category page (not in the app yet)",
};

/** A banner made of a picture the shop uploads. */
export function PictureEditor({ editing, onClose }: { editing: AdminBanner | null; onClose: () => void }) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? "");
  const [ctaText, setCtaText] = useState(editing?.ctaText ?? "");
  const [ctaUrl, setCtaUrl] = useState(editing?.ctaUrl ?? "");
  const [placement, setPlacement] = useState<BannerPlacement>(editing?.placement ?? "home_hero");
  const [active, setActive] = useState(editing?.active ?? true);
  const [isDefault, setIsDefault] = useState(editing?.isDefault ?? false);
  const [startsAt, setStartsAt] = useState(toDateInput(editing?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toDateInput(editing?.expiresAt));
  const [uploading, setUploading] = useState(false);

  const create = useCreateBanner();
  const update = useUpdateBanner(editing?.id ?? "");

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, "banner");
      setImageUrl(uploaded.url);
      toast.success("Picture added");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't upload the picture");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Write the heading");
      return;
    }
    if (startsAt && expiresAt && expiresAt < startsAt) {
      toast.error("The end is before the start");
      return;
    }
    if (uploading) {
      toast.error("The picture is still uploading");
      return;
    }
    const draft: BannerDraft = {
      title: title.trim(),
      // null (not undefined) so clearing a field on edit really clears it.
      subtitle: subtitle.trim() || null,
      // No image is allowed: the app then draws the title, subtitle and CTA
      // over its own artwork, which is how the default banner works.
      imageUrl: imageUrl.trim() || null,
      ctaText: ctaText.trim() || null,
      ctaUrl: ctaUrl.trim() || null,
      placement,
      layout: "picture",
      active,
      isDefault,
      // A date-less banner starts now and never ends.
      startsAt: startsAt ? startOfDay(startsAt) : null,
      expiresAt: expiresAt ? endOfDay(expiresAt) : null,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Saved");
      } else {
        await create.mutateAsync(draft);
        toast.success("Banner added");
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  const busy = create.isPending || update.isPending;
  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  return (
    <ModalWrapper
      open
      keepOpen
      onClose={onClose}
      title={editing ? "Change the banner" : "Add a banner picture"}
      width="max-w-lg"
      footer={
        <>
          <button
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={busy}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Picture <span className="text-text-tertiary font-normal">(optional)</span>
          </label>
          {imageUrl ? (
            <div className="relative rounded-input overflow-hidden bg-surface-variant aspect-video mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
            </div>
          ) : null}
          <label className="block border-2 border-dashed border-divider rounded-input p-4 text-center cursor-pointer hover:border-primary transition-colors">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
                e.target.value = "";
              }}
            />
            {uploading ? (
              <Loader2 className="w-5 h-5 text-accent animate-spin mx-auto" />
            ) : (
              <ImageIcon className="w-5 h-5 text-text-tertiary mx-auto" />
            )}
            <p className="text-xs text-text-secondary mt-2">
              {uploading ? "Uploading…" : imageUrl ? "Choose another picture" : "Choose a picture"}
            </p>
            <p className="text-xs text-text-tertiary mt-0.5">Wide pictures fit best, like 1600 × 900.</p>
          </label>
          {imageUrl && !uploading && (
            <button type="button" onClick={() => setImageUrl("")} className="mt-1 h-11 text-sm font-medium text-error hover:underline">
              Remove the picture
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Heading
            </label>
            <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
          </div>
          {/* The app shows only the top of the home page; the rest is for banners made earlier. */}
          <div className={placement === "home_hero" ? "hidden" : undefined}>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Where in the app?
            </label>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as BannerPlacement)}
              className={inputCls}
            >
              {(Object.keys(PLACEMENT_LABEL) as BannerPlacement[]).map((p) => (
                <option key={p} value={p}>
                  {PLACEMENT_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Second line (optional)
          </label>
          <input
            value={subtitle}
            maxLength={200}
            onChange={(e) => setSubtitle(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Words on the button
            </label>
            <input
              value={ctaText}
              maxLength={40}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="Shop Now"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              What opens when they tap it?
            </label>
            <OpensSelect id="picture-opens" value={ctaUrl} onChange={setCtaUrl} nothing="Nothing" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Starts on (optional)
            </label>
            <input
              type="date"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Ends on (optional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <p className="text-xs text-text-tertiary -mt-1">
          Leave both empty to show it until you turn it off. With an end date it
          goes away by itself, and your usual banner comes back.
        </p>

        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">
            This is my usual banner
            <span className="block text-xs font-normal text-text-tertiary">
              Shown when no other banner is running here.
            </span>
          </span>
          <Switch checked={isDefault} onChange={setIsDefault} label="This is my usual banner" />
        </label>

        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">Show it in the app</span>
          <Switch checked={active} onChange={setActive} label="Show it in the app" />
        </label>
      </div>
    </ModalWrapper>
  );
}
