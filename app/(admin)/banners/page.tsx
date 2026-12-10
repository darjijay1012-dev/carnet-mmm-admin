"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, GripVertical, Image as ImageIcon, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { EmptyState } from "@/components/shared/empty-state";
import {
  AdminBanner,
  BannerDraft,
  BannerPlacement,
  useAdminBanners,
  useCreateBanner,
  useDeleteBanner,
  useReorderBanners,
  useUpdateBanner,
} from "@/lib/api/banners";
import { uploadImage } from "@/lib/api/uploads";
import { formatDate } from "@/lib/utils/date";
import { Switch } from "@/components/shared/switch";

// Only `home_hero` is rendered by the app today. The rest are stored and the
// `offers` ones drive the flash-sale push, but nothing displays them yet — say
// so here rather than letting someone publish a banner that silently never
// appears.
/** ISO timestamp → the `yyyy-MM-dd` an <input type="date"> expects. */
/** ISO timestamp → the local YYYY-MM-DD a date input shows. */
function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * A date input's day as a timestamp in the admin's own time zone: the start of
 * the day for "Starts on", the end of it for "Ends on". `new Date("YYYY-MM-DD")`
 * is midnight UTC, so banners used to switch at 05:30 IST.
 */
const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString();
const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`).toISOString();

const PLACEMENT_LABEL: Record<BannerPlacement, string> = {
  home_hero: "Home Hero",
  home_promo: "Home Promo Tiles (not shown in app yet)",
  offers: "Offers Page (push only — not shown in app yet)",
  category_feature: "Category Feature (not shown in app yet)",
};

function BannerToggle({ banner }: { banner: AdminBanner }) {
  const update = useUpdateBanner(banner.id);
  const onClick = async () => {
    try {
      await update.mutateAsync({ active: !banner.active });
    } catch (err) {
      toast.error((err as Error).message || "Failed");
    }
  };
  return (
    <Switch checked={banner.active} onChange={() => onClick()} disabled={update.isPending} label="Banner active" />
  );
}

function BannerModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: AdminBanner | null;
}) {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [placement, setPlacement] = useState<BannerPlacement>("home_hero");
  const [active, setActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [uploading, setUploading] = useState(false);

  const create = useCreateBanner();
  const update = useUpdateBanner(editing?.id ?? "");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setSubtitle(editing?.subtitle ?? "");
      setImageUrl(editing?.imageUrl ?? "");
      setCtaText(editing?.ctaText ?? "");
      setCtaUrl(editing?.ctaUrl ?? "");
      setPlacement(editing?.placement ?? "home_hero");
      setActive(editing?.active ?? true);
      setIsDefault(editing?.isDefault ?? false);
      setStartsAt(toDateInput(editing?.startsAt));
      setExpiresAt(toDateInput(editing?.expiresAt));
    }
  }, [open, editing]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, "banner");
      setImageUrl(uploaded.url);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error((err as Error).message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (startsAt && expiresAt && expiresAt < startsAt) {
      toast.error("The end date can't be before the start date");
      return;
    }
    if (uploading) {
      toast.error("Wait for the image to finish uploading");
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
      active,
      isDefault,
      // A date-less banner starts now and never ends.
      startsAt: startsAt ? startOfDay(startsAt) : null,
      expiresAt: expiresAt ? endOfDay(expiresAt) : null,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Banner updated");
      } else {
        await create.mutateAsync(draft);
        toast.success("Banner created");
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  };

  const busy = create.isPending || update.isPending;
  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editing ? "Edit Banner" : "Add Banner"}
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
            {busy ? "Saving…" : "Save Banner"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Banner Image <span className="text-text-tertiary font-normal">(optional)</span>
          </label>
          {imageUrl ? (
            <div className="relative rounded-input overflow-hidden bg-surface-variant aspect-[3/1] mb-2">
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
              {uploading ? "Uploading…" : imageUrl ? "Replace image" : "Click to upload"}
            </p>
          </label>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Or paste image URL"
            className={inputCls + " mt-2"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Title <span className="text-error">*</span>
            </label>
            <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Placement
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
            Subtitle (optional)
          </label>
          <input
            value={subtitle}
            maxLength={200}
            onChange={(e) => setSubtitle(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              CTA Text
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
              CTA URL
            </label>
            <input
              value={ctaUrl}
              maxLength={500}
              onChange={(e) => setCtaUrl(e.target.value)}
              placeholder="/products/123"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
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
        <p className="text-[11px] text-text-tertiary -mt-1">
          Leave both empty to run from now until you switch it off. A banner
          with an end date disappears on its own and the default comes back.
        </p>

        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">
            Default banner
            <span className="block text-[11px] font-normal text-text-tertiary">
              Shown only while no campaign is running in this slot.
            </span>
          </span>
          <Switch checked={isDefault} onChange={setIsDefault} label="Default banner" />
        </label>

        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">Active</span>
          <Switch checked={active} onChange={setActive} label="Active" />
        </label>
      </div>
    </ModalWrapper>
  );
}

export default function BannersPage() {
  const banners = useAdminBanners();
  const reorder = useReorderBanners();
  const remove = useDeleteBanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [toDelete, setToDelete] = useState<AdminBanner | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const list = banners.data ?? [];

  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    const ids = list.map((b) => b.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setDragId(null);
    try {
      await reorder.mutateAsync(ids);
      toast.success("Order saved");
    } catch (err) {
      toast.error((err as Error).message || "Failed to reorder");
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`Deleted ${toDelete.title}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} banners total
        </p>
        <button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Banner
        </button>
      </div>

      {banners.isLoading ? (
        <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading banners…
        </div>
      ) : list.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card p-12">
          <EmptyState
            icon={ImageIcon}
            title="No banners yet"
            description="Add hero, category or checkout banners for the customer app."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((banner) => (
            <div
              key={banner.id}
              draggable
              onDragStart={() => setDragId(banner.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(banner.id)}
              className={`bg-surface rounded-card shadow-card overflow-hidden border border-divider ${
                dragId === banner.id ? "opacity-50" : ""
              }`}
            >
              <div className="relative aspect-[3/1] bg-surface-variant">
                {banner.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  // A text banner has no image; show its words the way the app
                  // will, rather than a broken-image icon.
                  <div className="w-full h-full flex flex-col items-center justify-center px-4 text-center">
                    <p className="text-sm font-semibold text-text-primary truncate max-w-full">
                      {banner.title}
                    </p>
                    {banner.subtitle && (
                      <p className="text-xs text-text-tertiary truncate max-w-full">
                        {banner.subtitle}
                      </p>
                    )}
                    <span className="mt-1 text-[10px] uppercase tracking-wide text-text-tertiary">
                      Text banner
                    </span>
                  </div>
                )}
                {banner.isDefault && (
                  <span className="absolute top-2 right-2 text-[10px] font-semibold bg-black/55 text-white rounded px-1.5 py-0.5">
                    DEFAULT
                  </span>
                )}
                <GripVertical className="absolute top-2 left-2 w-4 h-4 text-white/80 bg-black/30 rounded p-0.5 cursor-grab" />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {banner.title}
                    </p>
                    <p className="text-xs text-text-tertiary mt-0.5">
                      {PLACEMENT_LABEL[banner.placement]}
                    </p>
                  </div>
                  <BannerToggle banner={banner} />
                </div>
                {(banner.startsAt || banner.expiresAt) && (
                  <p className="text-[11px] text-text-tertiary mt-2">
                    {banner.startsAt ? formatDate(banner.startsAt) : "Active"}
                    {" → "}
                    {banner.expiresAt ? formatDate(banner.expiresAt) : "No end"}
                  </p>
                )}
                <div className="flex gap-2 mt-3 pt-3 border-t border-divider">
                  <button
                    onClick={() => {
                      setEditing(banner);
                      setModalOpen(true);
                    }}
                    className="flex-1 text-xs text-text-secondary border border-divider rounded-button h-9 hover:bg-surface-variant flex items-center justify-center gap-1"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => setToDelete(banner)}
                    className="text-error border border-error/30 rounded-button h-9 px-3 hover:bg-error-surface flex items-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BannerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        itemName={toDelete?.title ?? ""}
        itemType="banner"
      />
    </div>
  );
}
