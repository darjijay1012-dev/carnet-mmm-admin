"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, MapPin, Search, Loader2, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { EmptyState } from "@/components/shared/empty-state";
import {
  DeliveryZone,
  useCheckPincode,
  useCreateZone,
  useDeleteZone,
  useDeliveryZones,
  useUpdateZone,
  ZoneDraft,
} from "@/lib/api/zones";
import { formatINR } from "@/lib/utils/currency";

function ZoneToggle({ zone }: { zone: DeliveryZone }) {
  const update = useUpdateZone(zone.id);
  const onClick = async () => {
    try {
      await update.mutateAsync({ active: !zone.active });
    } catch (err) {
      toast.error((err as Error).message || "Failed");
    }
  };
  return (
    <button
      onClick={onClick}
      disabled={update.isPending}
      className={`relative w-10 h-5 rounded-pill transition-colors flex-shrink-0 ${
        zone.active ? "bg-accent" : "bg-surface-variant border border-divider"
      } ${update.isPending ? "opacity-50" : ""}`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          zone.active ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function ZoneModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: DeliveryZone | null;
}) {
  const [letter, setLetter] = useState("");
  const [name, setName] = useState("");
  const [coverage, setCoverage] = useState("");
  const [pincodes, setPincodes] = useState("");
  const [deliveryDays, setDeliveryDays] = useState(1);
  const [charge, setCharge] = useState(0);
  const [freeAbove, setFreeAbove] = useState("");
  const [active, setActive] = useState(true);

  const create = useCreateZone();
  const update = useUpdateZone(editing?.id ?? "");

  useEffect(() => {
    if (open) {
      if (editing) {
        setLetter(editing.letter);
        setName(editing.name);
        setCoverage(editing.coverage ?? "");
        setPincodes(editing.pincodes.join(", "));
        setDeliveryDays(editing.deliveryDays);
        setCharge(editing.charge);
        setFreeAbove(editing.freeAbove != null ? String(editing.freeAbove) : "");
        setActive(editing.active);
      } else {
        setLetter("");
        setName("");
        setCoverage("");
        setPincodes("");
        setDeliveryDays(1);
        setCharge(0);
        setFreeAbove("");
        setActive(true);
      }
    }
  }, [open, editing]);

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  const handleSave = async () => {
    if (!letter.trim() || !name.trim() || charge < 0) {
      toast.error("Letter, name and charge are required");
      return;
    }
    const draft: ZoneDraft = {
      letter: letter.trim().toUpperCase(),
      name: name.trim(),
      coverage: coverage.trim() || undefined,
      pincodes: pincodes
        .split(",")
        .map((p) => p.trim())
        .filter((p) => /^\d{6}$/.test(p)),
      deliveryDays,
      charge,
      freeAbove: freeAbove ? Number(freeAbove) : undefined,
      active,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Zone updated");
      } else {
        await create.mutateAsync(draft);
        toast.success("Zone created");
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  };

  const busy = create.isPending || update.isPending;

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editing ? "Edit Delivery Zone" : "Add Delivery Zone"}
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
            {busy ? "Saving…" : "Save Zone"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Letter (A, B, …)
            </label>
            <input
              value={letter}
              onChange={(e) => setLetter(e.target.value.toUpperCase().slice(0, 2))}
              className={inputCls}
              maxLength={2}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Zone Name <span className="text-error">*</span>
            </label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Coverage (description)
          </label>
          <input
            value={coverage}
            onChange={(e) => setCoverage(e.target.value)}
            placeholder="Inner Godhra, MG Road, Pinjarwad"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Pincodes (6-digit, comma-separated)
          </label>
          <textarea
            value={pincodes}
            onChange={(e) => setPincodes(e.target.value)}
            rows={3}
            placeholder="389001, 389002, 389003"
            className="bg-surface-variant border border-divider rounded-input p-3 text-sm w-full focus:outline-none focus:border-primary resize-none"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Days</label>
            <input
              type="number"
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(Number(e.target.value))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Charge ₹</label>
            <input
              type="number"
              value={charge}
              onChange={(e) => setCharge(Number(e.target.value))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Free Above ₹
            </label>
            <input
              type="number"
              value={freeAbove}
              onChange={(e) => setFreeAbove(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">Active</span>
          <div
            onClick={() => setActive(!active)}
            className={`relative w-10 h-5 rounded-pill transition-colors ${
              active ? "bg-accent" : "bg-surface-variant border border-divider"
            }`}
          >
            <div
              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                active ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </div>
        </label>
      </div>
    </ModalWrapper>
  );
}

function PincodeChecker() {
  const [pincode, setPincode] = useState("");
  const check = useCheckPincode();

  const onCheck = async () => {
    if (!/^\d{6}$/.test(pincode)) {
      toast.error("Enter a 6-digit pincode");
      return;
    }
    try {
      await check.mutateAsync(pincode);
    } catch (err) {
      toast.error((err as Error).message || "Lookup failed");
    }
  };

  const result = check.data;

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
        <Search className="w-4 h-4 text-text-secondary" />
        Check Pincode
      </h3>
      <p className="text-xs text-text-tertiary mb-3">
        Calls <span className="font-mono">/v1/admin/settings/pincode-check</span> to see whether a
        pincode is serviceable and which zone it falls in.
      </p>
      <div className="flex gap-2">
        <input
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="389001"
          className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm flex-1 focus:outline-none focus:border-primary"
        />
        <button
          onClick={onCheck}
          disabled={check.isPending}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 disabled:opacity-60"
        >
          {check.isPending ? "…" : "Check"}
        </button>
      </div>
      {result && (
        <div
          className={`mt-4 rounded-input p-3 border ${
            result.serviceable
              ? "border-success/30 bg-success-surface/50"
              : "border-error/30 bg-error-surface/50"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            {result.serviceable ? (
              <CheckCircle className="w-4 h-4 text-success" />
            ) : (
              <XCircle className="w-4 h-4 text-error" />
            )}
            <p
              className={`text-sm font-semibold ${
                result.serviceable ? "text-success" : "text-error"
              }`}
            >
              {result.pincode} —{" "}
              {result.serviceable ? "Serviceable" : "Not serviceable"}
            </p>
          </div>
          {result.city && (
            <p className="text-xs text-text-secondary">
              {result.city}
              {result.state ? `, ${result.state}` : ""}
            </p>
          )}
          {result.zone && (
            <p className="text-xs text-text-secondary mt-1">
              Zone {result.zone.letter} · {result.zone.name} ·{" "}
              {result.charge != null ? formatINR(result.charge) : "—"} ·{" "}
              {result.deliveryDays ?? "?"} day delivery
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ZonesPage() {
  const zones = useDeliveryZones();
  const remove = useDeleteZone();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryZone | null>(null);
  const [toDelete, setToDelete] = useState<DeliveryZone | null>(null);

  const list = zones.data ?? [];

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`Deleted zone ${toDelete.letter}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} delivery zones · {list.reduce((s, z) => s + z.pincodes.length, 0)} pincodes
        </p>
        <button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Zone
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-3">
          {zones.isLoading ? (
            <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading zones…
            </div>
          ) : list.length === 0 ? (
            <div className="bg-surface rounded-card shadow-card p-12">
              <EmptyState icon={MapPin} title="No delivery zones yet" />
            </div>
          ) : (
            list.map((z) => (
              <div
                key={z.id}
                className="bg-surface rounded-card shadow-card p-4 flex items-center gap-4"
              >
                <div
                  className="w-12 h-12 rounded-input flex items-center justify-center font-bold text-lg flex-shrink-0"
                  style={{
                    background: z.color || "#FFF3D6",
                    color: "#1A1A2E",
                  }}
                >
                  {z.letter}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-text-primary">{z.name}</p>
                  <p className="text-xs text-text-tertiary mt-0.5 truncate">
                    {z.coverage || `${z.pincodes.length} pincodes`}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-text-secondary">
                    <span>{z.deliveryDays}-day</span>
                    <span>{formatINR(z.charge)}</span>
                    {z.freeAbove != null && (
                      <span className="text-success">Free above {formatINR(z.freeAbove)}</span>
                    )}
                  </div>
                </div>
                <ZoneToggle zone={z} />
                <button
                  onClick={() => {
                    setEditing(z);
                    setModalOpen(true);
                  }}
                  className="w-8 h-8 rounded-md hover:bg-surface-variant text-text-tertiary flex items-center justify-center"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setToDelete(z)}
                  className="w-8 h-8 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
        <div>
          <PincodeChecker />
        </div>
      </div>

      <ZoneModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} />
      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        itemName={toDelete?.name ?? ""}
        itemType="zone"
      />
    </div>
  );
}
