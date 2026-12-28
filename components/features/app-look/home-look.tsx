"use client";

import { Check, Edit, GripVertical, ImageIcon, Loader2, Plus, Smartphone, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { Switch } from "@/components/shared/switch";
import {
  useAdminBanners,
  useDeleteBanner,
  useReorderBanners,
  useShowBanner,
  useUpdateBanner,
  type AdminBanner,
  type BannerLayout,
  type HeaderLook,
} from "@/lib/api/banners";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

import { HeaderEditor } from "./header-editor";
import { HeaderPreview, PicturePreview } from "./looks";
import { PLACEMENT_LABEL, PictureEditor } from "./picture-editor";

const layoutOf = (b: AdminBanner): BannerLayout => b.layout ?? "picture";

const EXAMPLE_LOOK: HeaderLook = { background: "#FFC62E", shape: "#FFFFFF", star: "#FF8F6B", button: null, picture: "cutout" };

const wordsOf = (b: AdminBanner) => ({ title: b.title, subtitle: b.subtitle ?? "", button: b.ctaText ?? "", imageUrl: b.imageUrl });

/** In a few words: is it in the app, and if not, why not. */
function statusOf(b: AdminBanner, showing: AdminBanner | undefined): { text: string; tone: "on" | "wait" | "off" } {
  const now = Date.now();
  if (b.showing) return { text: "In the app now", tone: "on" };
  if (!b.active) return { text: "Switched off", tone: "off" };
  if (b.expiresAt && Date.parse(b.expiresAt) <= now) return { text: `Ended ${formatDate(b.expiresAt)}`, tone: "off" };
  if (b.startsAt && Date.parse(b.startsAt) > now) return { text: `Starts ${formatDate(b.startsAt)}`, tone: "wait" };
  if (b.placement !== "home_hero") return { text: "Not in the app yet", tone: "off" };
  if (!showing) return { text: "Waiting", tone: "wait" };
  return {
    text: showing.expiresAt ? `Waiting until “${showing.title}” ends` : `Waiting: “${showing.title}” is shown`,
    tone: "wait",
  };
}

/** The two ways the top of the home page can look. One tap changes it. */
function Choice({
  title,
  about,
  on,
  busy,
  disabled,
  onUse,
  children,
}: {
  title: string;
  about: string;
  on: boolean;
  busy: boolean;
  disabled?: boolean;
  onUse: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("bg-surface rounded-card shadow-card border-2 p-4 flex gap-4 items-center", on ? "border-primary" : "border-transparent")}>
      <div className="w-28 sm:w-36 flex-shrink-0 rounded-2xl border-4 border-primary overflow-hidden">{children}</div>
      <div className="min-w-0">
        <h3 className="text-text-primary font-semibold text-[17px]">{title}</h3>
        <p className="text-text-secondary text-[13px] mt-1 leading-relaxed">{about}</p>
        {on ? (
          <p className="mt-3 inline-flex items-center gap-1.5 h-11 text-success text-sm font-semibold">
            <Check className="w-4 h-4" strokeWidth={3} /> In the app now
          </p>
        ) : (
          <button
            type="button"
            onClick={onUse}
            disabled={busy || disabled}
            className="mt-3 h-11 px-5 rounded-button bg-primary text-white text-sm font-semibold hover:bg-primary-light disabled:opacity-60 inline-flex items-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Use this
          </button>
        )}
      </div>
    </div>
  );
}

function ActiveSwitch({ banner, disabled }: { banner: AdminBanner; disabled: boolean }) {
  const update = useUpdateBanner(banner.id);
  return (
    <Switch
      checked={banner.active}
      disabled={disabled || update.isPending}
      label={`Show ${banner.title} in the app`}
      onChange={async (active) => {
        try {
          await update.mutateAsync({ active });
        } catch (err) {
          toast.error((err as Error).message || "Couldn't change it. Try again.");
        }
      }}
    />
  );
}

/** "Home page": which look is at the top, and all the banners made so far. */
export function HomeLook({ canWrite }: { canWrite: boolean }) {
  const banners = useAdminBanners();
  const reorder = useReorderBanners();
  const remove = useDeleteBanner();
  const show = useShowBanner();
  const [editor, setEditor] = useState<{ layout: BannerLayout; editing: AdminBanner | null } | null>(null);
  const [toDelete, setToDelete] = useState<AdminBanner | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const list = banners.data ?? [];
  const showing = list.find((b) => b.showing);
  const now = showing ? layoutOf(showing) : null;
  const newest = (layout: BannerLayout) =>
    list.find((b) => b.showing && layoutOf(b) === layout) ?? list.find((b) => b.placement === "home_hero" && layoutOf(b) === layout);
  const header = newest("header");
  const picture = newest("picture");
  // A server from before headers would save one as an ordinary banner.
  const oldServer = list.length > 0 && list.every((b) => b.layout === undefined);

  const put = async (which: { id: string } | { layout: BannerLayout }) => {
    try {
      const { banner, switchedOff } = await show.mutateAsync(which);
      if (!banner && "layout" in which) return setEditor({ layout: which.layout, editing: null });
      toast.success(
        switchedOff.length
          ? `“${banner!.title}” is in the app. Switched off: ${switchedOff.join(", ")}.`
          : `“${banner!.title}” is in the app within a minute.`,
        { duration: 6000 },
      );
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change it. Try again.");
    }
  };

  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) return setDragId(null);
    const ids = list.map((b) => b.id);
    ids.splice(ids.indexOf(targetId), 0, ids.splice(ids.indexOf(dragId), 1)[0]);
    setDragId(null);
    try {
      await reorder.mutateAsync(ids);
      toast.success("Saved in this order");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save the order");
    }
  };

  if (banners.isLoading) {
    return (
      <div className="py-16 text-center text-text-secondary text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-text-primary font-semibold text-lg mb-3">What is at the top of the home page?</h2>
        <div className="grid lg:grid-cols-2 gap-4">
          <Choice
            title="Banner picture"
            about="A picture you upload, on a white page. Good when you have a finished banner."
            on={now === "picture"}
            busy={show.isPending}
            disabled={!canWrite}
            onUse={() => put({ layout: "picture" })}
          >
            <PicturePreview imageUrl={picture?.imageUrl ?? null} title={picture?.title} />
          </Choice>
          <Choice
            title="Colour header"
            about="The whole top in one colour, with your words, a button and a product picture. We help you make it."
            on={now === "header"}
            busy={show.isPending}
            disabled={!canWrite || oldServer}
            onUse={() => put({ layout: "header" })}
          >
            <HeaderPreview
              words={header ? wordsOf(header) : { title: "Merry Christmas", subtitle: "Perfect for gifting", button: "Shop now", imageUrl: null }}
              look={header?.look ?? EXAMPLE_LOOK}
            />
          </Choice>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-text-primary font-semibold text-lg">Your banners and headers</h2>
            {list.length > 1 && <p className="text-text-secondary text-[13px]">The first one that is on is shown. Drag to change the order.</p>}
          </div>
          {canWrite && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setEditor({ layout: "picture", editing: null })} className="h-11 px-4 rounded-button border border-divider bg-surface text-text-primary text-sm font-medium hover:bg-surface-variant inline-flex items-center gap-2">
                <Plus className="w-4 h-4" /> Banner picture
              </button>
              {!oldServer && (
                <button type="button" onClick={() => setEditor({ layout: "header", editing: null })} className="h-11 px-4 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-sm font-semibold inline-flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Colour header
                </button>
              )}
            </div>
          )}
        </div>

        {list.length === 0 ? (
          <div className="bg-surface rounded-card shadow-card p-10 text-center">
            <ImageIcon className="w-8 h-8 mx-auto text-text-tertiary" />
            <p className="text-text-primary font-semibold mt-3">Nothing here yet</p>
            <p className="text-text-secondary text-sm mt-1">Until you add one, the app&apos;s home page starts with the categories.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {list.map((b) => {
              const status = statusOf(b, showing);
              return (
                <article
                  key={b.id}
                  draggable={canWrite}
                  onDragStart={() => setDragId(b.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(b.id)}
                  className={cn("bg-surface rounded-card shadow-card overflow-hidden border-2 flex flex-col", b.showing ? "border-primary" : "border-transparent", dragId === b.id && "opacity-50")}
                >
                  <div className="relative h-44 bg-surface-variant overflow-hidden flex items-start justify-center">
                    {layoutOf(b) === "header" ? (
                      <HeaderPreview words={wordsOf(b)} look={b.look ?? EXAMPLE_LOOK} className="-mt-[34%]" />
                    ) : b.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.imageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <p className="m-auto px-4 text-center text-text-primary font-semibold">{b.title}</p>
                    )}
                    {canWrite && list.length > 1 && (
                      <GripVertical className="absolute top-2 left-2 w-7 h-7 p-1 text-white bg-black/45 rounded-lg cursor-grab" aria-hidden />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-text-primary text-[15px] font-semibold truncate">{b.title}</p>
                        <p className="text-text-secondary text-[13px] mt-0.5">
                          {layoutOf(b) === "header" ? "Colour header" : b.placement === "home_hero" ? "Banner picture" : PLACEMENT_LABEL[b.placement]}
                          {b.isDefault && " · your usual one"}
                        </p>
                      </div>
                      <ActiveSwitch banner={b} disabled={!canWrite} />
                    </div>
                    <p className={cn("text-[13px] font-medium mt-2 flex items-center gap-1.5", status.tone === "on" ? "text-success" : status.tone === "wait" ? "text-accent-dark" : "text-text-secondary")}>
                      {status.tone === "on" && <Smartphone className="w-4 h-4" />} {status.text}
                      {b.showing && b.expiresAt && `, until ${formatDate(b.expiresAt)}`}
                    </p>
                    {canWrite && (
                      <div className="flex gap-2 mt-auto pt-4">
                        <button type="button" onClick={() => setEditor({ layout: layoutOf(b), editing: b })} className="flex-1 h-11 rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant inline-flex items-center justify-center gap-1.5">
                          <Edit className="w-4 h-4" /> Change
                        </button>
                        {!b.showing && b.placement === "home_hero" && !oldServer && (
                          <button type="button" disabled={show.isPending} onClick={() => put({ id: b.id })} className="flex-1 h-11 rounded-button bg-primary text-white text-sm font-medium hover:bg-primary-light disabled:opacity-60">
                            Show now
                          </button>
                        )}
                        <button type="button" aria-label={`Delete ${b.title}`} onClick={() => setToDelete(b)} className="h-11 w-11 rounded-button border border-error/30 text-error hover:bg-error-surface inline-flex items-center justify-center">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {editor?.layout === "header" && <HeaderEditor editing={editor.editing} onClose={() => setEditor(null)} />}
      {editor?.layout === "picture" && <PictureEditor editing={editor.editing} onClose={() => setEditor(null)} />}
      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await remove.mutateAsync(toDelete.id);
            toast.success(`Deleted ${toDelete.title}`);
            setToDelete(null);
          } catch (err) {
            toast.error((err as Error).message || "Couldn't delete it");
          }
        }}
        itemName={toDelete?.title ?? ""}
        itemType="banner"
      />
    </div>
  );
}
