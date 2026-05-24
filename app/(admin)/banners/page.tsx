"use client";

import { useState } from "react";
import { Plus, Edit, Trash2, GripVertical, Image } from "lucide-react";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { formatDate } from "@/lib/utils/date";
import { bannerMockData } from "@/lib/mock/notifications";

const POSITION_STYLES: Record<string, { bg: string; text: string }> = {
  "Home Hero": { bg: "#EBF0FF", text: "#1C2951" },
  "Category": { bg: "#FFF3D6", text: "#E8A020" },
  "Offers": { bg: "#E8F5EE", text: "#2D9B4E" },
};

interface BannerItem {
  id: string;
  title: string;
  imageUrl: string;
  position: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export default function BannersPage() {
  const [banners, setBanners] = useState<BannerItem[]>(bannerMockData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editBanner, setEditBanner] = useState<BannerItem | null>(null);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formPosition, setFormPosition] = useState("Home Hero");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formActive, setFormActive] = useState(true);

  function openAddModal() {
    setEditBanner(null);
    setFormTitle("");
    setFormPosition("Home Hero");
    setFormImageUrl("");
    setFormStartDate("");
    setFormEndDate("");
    setFormActive(true);
    setModalOpen(true);
  }

  function openEditModal(banner: BannerItem) {
    setEditBanner(banner);
    setFormTitle(banner.title);
    setFormPosition(banner.position);
    setFormImageUrl(banner.imageUrl);
    setFormStartDate(banner.startDate);
    setFormEndDate(banner.endDate);
    setFormActive(banner.active);
    setModalOpen(true);
  }

  function handleSave() {
    if (editBanner) {
      setBanners((prev) =>
        prev.map((b) =>
          b.id === editBanner.id
            ? { ...b, title: formTitle, position: formPosition, imageUrl: formImageUrl, startDate: formStartDate, endDate: formEndDate, active: formActive }
            : b
        )
      );
    } else {
      const newBanner: BannerItem = {
        id: `B${Date.now()}`,
        title: formTitle,
        position: formPosition,
        imageUrl: formImageUrl,
        startDate: formStartDate,
        endDate: formEndDate,
        active: formActive,
      };
      setBanners((prev) => [...prev, newBanner]);
    }
    setModalOpen(false);
  }

  function handleDelete(id: string) {
    setBanners((prev) => prev.filter((b) => b.id !== id));
  }

  function toggleActive(id: string) {
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b)));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4" style={{ marginTop: -8 }}>
        <p className="text-text-secondary" style={{ fontSize: 12.5 }}>
          {banners.length} banners · {banners.filter((b) => b.active).length} active
        </p>
        <button
          onClick={openAddModal}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Banner
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {banners.map((banner) => {
          const posStyle = POSITION_STYLES[banner.position] ?? { bg: "#EEEDF0", text: "#4F5369" };
          const isExpired = new Date(banner.endDate) < new Date();
          return (
            <div
              key={banner.id}
              className={`bg-surface rounded-card shadow-card overflow-hidden ${!banner.active || isExpired ? "opacity-60" : ""}`}
            >
              {/* Banner Image Placeholder */}
              <div className="relative">
                <div className="w-full bg-surface-variant flex items-center justify-center" style={{ aspectRatio: "16/6" }}>
                  <div className="flex flex-col items-center gap-1.5 text-text-tertiary">
                    <Image className="w-8 h-8" />
                    <span className="text-xs">Banner Image</span>
                    <span className="text-[10px] opacity-60">{banner.position}</span>
                  </div>
                </div>
                {/* Drag handle overlay */}
                <div className="absolute top-2 left-2 bg-white/80 rounded p-1">
                  <GripVertical className="w-4 h-4 text-text-tertiary" />
                </div>
                {/* Position chip overlay */}
                <div className="absolute top-2 right-2">
                  <span
                    className="text-xs font-medium px-2.5 py-1 rounded-pill"
                    style={{ backgroundColor: posStyle.bg, color: posStyle.text }}
                  >
                    {banner.position}
                  </span>
                </div>
              </div>

              {/* Card Content */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-text-primary font-semibold text-sm">{banner.title}</p>
                    <p className="text-text-tertiary text-xs mt-1">
                      {formatDate(banner.startDate)} – {formatDate(banner.endDate)}
                      {isExpired && (
                        <span className="ml-2 text-error font-medium">Expired</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-divider">
                  {/* Active Toggle */}
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => toggleActive(banner.id)}
                      className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${banner.active ? "bg-accent" : "bg-surface-variant border border-divider"}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${banner.active ? "translate-x-5" : "translate-x-0.5"}`} />
                    </div>
                    <span className={`text-xs font-medium ${banner.active ? "text-success" : "text-text-tertiary"}`}>
                      {banner.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(banner)}
                      className="text-text-tertiary hover:text-primary transition-colors p-1.5 rounded"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(banner.id)}
                      className="text-text-tertiary hover:text-error transition-colors p-1.5 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Banner Modal */}
      <ModalWrapper
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editBanner ? "Edit Banner" : "Add New Banner"}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide">
              Banner Title
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Back to School Sale"
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
            />
          </div>

          <div>
            <label className="block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide">
              Position
            </label>
            <select
              value={formPosition}
              onChange={(e) => setFormPosition(e.target.value)}
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
            >
              <option value="Home Hero">Home Hero</option>
              <option value="Category">Category</option>
              <option value="Offers">Offers</option>
            </select>
          </div>

          <div>
            <label className="block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide">
              Image URL
            </label>
            <input
              type="url"
              value={formImageUrl}
              onChange={(e) => setFormImageUrl(e.target.value)}
              placeholder="https://..."
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide">
                Start Date
              </label>
              <input
                type="date"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
              />
            </div>
            <div>
              <label className="block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide">
                End Date
              </label>
              <input
                type="date"
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
              />
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-text-primary text-sm font-medium">Active</p>
              <p className="text-text-tertiary text-xs">Show this banner in the app</p>
            </div>
            <div
              onClick={() => setFormActive(!formActive)}
              className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${formActive ? "bg-accent" : "bg-surface-variant border border-divider"}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${formActive ? "translate-x-5" : "translate-x-0.5"}`} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="flex-1 border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex-1 bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 transition-colors"
            >
              {editBanner ? "Save Changes" : "Add Banner"}
            </button>
          </div>
        </div>
      </ModalWrapper>
    </div>
  );
}
