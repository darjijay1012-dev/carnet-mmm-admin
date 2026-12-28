"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, MapPin, Search, Loader2, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { EmptyState } from "@/components/shared/empty-state";
import {
  DeliveryZone,
  formatDeliveryDays,
  useCheckPincode,
  useCreateZone,
  useDeleteZone,
  useDeliveryZones,
  useUpdateZone,
  ZoneDraft,
} from "@/lib/api/zones";
import { formatINR } from "@/lib/utils/currency";
import { Switch } from "@/components/shared/switch";
import { ApiError } from "@/lib/api/client";
import { useCan } from "@/lib/hooks/use-can";

function ZoneToggle({ zone, disabled }: { zone: DeliveryZone; disabled?: boolean }) {
  const update = useUpdateZone(zone.id);
  const onClick = async () => {
    try {
      await update.mutateAsync({ active: !zone.active });
      toast.success(`${zone.name}: ${zone.active ? "off" : "on"}`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };
  return (
    <Switch
      checked={zone.active}
      onChange={() => onClick()}
      disabled={disabled || update.isPending}
      label="Zone active"
    />
  );
}

/** Splits on commas, spaces or new lines; returns the valid and the rejected entries. */
function parsePincodes(text: string): { valid: string[]; invalid: string[] } {
  const entries = text
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const valid = [...new Set(entries.filter((p) => /^\d{6}$/.test(p)))];
  const invalid = entries.filter((p) => !/^\d{6}$/.test(p));
  return { valid, invalid };
}

type FreeMode = "none" | "above" | "always";

function ZoneModal({
  open,
  onClose,
  editing,
  existing,
}: {
  open: boolean;
  onClose: () => void;
  editing: DeliveryZone | null;
  existing: DeliveryZone[];
}) {
  const [letter, setLetter] = useState("");
  const [name, setName] = useState("");
  const [coverage, setCoverage] = useState("");
  const [pincodes, setPincodes] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("1-2 days");
  const [charge, setCharge] = useState("0");
  const [freeMode, setFreeMode] = useState<FreeMode>("none");
  const [freeAbove, setFreeAbove] = useState("");
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const create = useCreateZone();
  const update = useUpdateZone(editing?.id ?? "");

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setLetter(editing.letter);
      setName(editing.name);
      setCoverage(editing.coverage ?? "");
      setPincodes(editing.pincodes.join(", "));
      setDeliveryDays(editing.deliveryDays != null ? formatDeliveryDays(editing.deliveryDays) : "");
      setCharge(String(editing.charge ?? 0));
      if (editing.freeAbove === "Always Free") {
        setFreeMode("always");
        setFreeAbove("");
      } else if (typeof editing.freeAbove === "number") {
        setFreeMode("above");
        setFreeAbove(String(editing.freeAbove));
      } else {
        setFreeMode("none");
        setFreeAbove("");
      }
      setActive(editing.active);
    } else {
      setLetter("");
      setName("");
      setCoverage("");
      setPincodes("");
      setDeliveryDays("1-2 days");
      setCharge("0");
      setFreeMode("none");
      setFreeAbove("");
      setActive(true);
    }
  }, [open, editing]);

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
  const errCls = "border-error focus:border-error";

  const handleSave = async () => {
    const next: Record<string, string> = {};
    const letterValue = letter.trim().toUpperCase();
    const chargeValue = Number(charge);
    const freeValue = Number(freeAbove);
    const { valid, invalid } = parsePincodes(pincodes);

    if (!letterValue) next.letter = "Zone letter is required";
    else if (existing.some((z) => z.letter.toUpperCase() === letterValue && z.id !== editing?.id)) {
      next.letter = `Zone ${letterValue} already exists`;
    }
    if (!name.trim()) next.name = "Zone name is required";
    if (!deliveryDays.trim()) next.deliveryDays = "Delivery time is required";
    if (charge.trim() === "" || !Number.isFinite(chargeValue) || chargeValue < 0) {
      next.charge = "Enter a delivery charge of ₹0 or more";
    }
    if (freeMode === "above" && (freeAbove.trim() === "" || !Number.isFinite(freeValue) || freeValue <= 0)) {
      next.freeAbove = "Enter the order amount above which delivery is free";
    }
    if (invalid.length) {
      next.pincodes = `Not 6-digit pincodes: ${invalid.slice(0, 5).join(", ")}${invalid.length > 5 ? "…" : ""}`;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error(Object.values(next)[0]);
      return;
    }

    const draft: ZoneDraft = {
      letter: letterValue,
      name: name.trim(),
      coverage: coverage.trim(),
      pincodes: valid,
      deliveryDays: deliveryDays.trim(),
      charge: Math.round(chargeValue * 100) / 100,
      freeAbove: freeMode === "always" ? "Always Free" : freeMode === "above" ? freeValue : null,
      active,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Saved");
      } else {
        await create.mutateAsync(draft);
        toast.success("Area added");
      }
      onClose();
    } catch (err) {
      const e = err as ApiError;
      if (e.field) setErrors({ [e.field.split(".")[0]]: e.message });
      toast.error(e.message || "Couldn't save. Try again.");
    }
  };

  const busy = create.isPending || update.isPending;
  const FieldError = ({ name: key }: { name: string }) =>
    errors[key] ? <p className="text-xs text-error mt-1">{errors[key]}</p> : null;

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editing ? "Edit Delivery Zone" : "Add Delivery Zone"}
      width="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="zone-form"
            disabled={busy}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save Zone"}
          </button>
        </>
      }
    >
      <form
        id="zone-form"
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void handleSave();
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Letter (A, B, …) <span className="text-error">*</span>
            </label>
            <input
              value={letter}
              onChange={(e) => setLetter(e.target.value.toUpperCase().replace(/\s/g, "").slice(0, 4))}
              className={`${inputCls} ${errors.letter ? errCls : ""}`}
              maxLength={4}
              placeholder="A"
            />
            <FieldError name="letter" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Zone Name <span className="text-error">*</span>
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputCls} ${errors.name ? errCls : ""}`}
              placeholder="Godhra City"
            />
            <FieldError name="name" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Which places? (for you to remember)
          </label>
          <input
            value={coverage}
            onChange={(e) => setCoverage(e.target.value)}
            placeholder="Inner Godhra, MG Road, Pinjarwad"
            className={inputCls}
            maxLength={300}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Pincodes (6-digit, separated by commas, spaces or new lines)
          </label>
          <textarea
            value={pincodes}
            onChange={(e) => setPincodes(e.target.value)}
            rows={3}
            placeholder="389001, 389002, 389003"
            className={`bg-surface-variant border border-divider rounded-input p-3 text-sm w-full focus:outline-none focus:border-primary resize-none ${errors.pincodes ? errCls : ""}`}
          />
          <FieldError name="pincodes" />
          {!errors.pincodes && pincodes.trim() && (
            <p className="text-xs text-text-tertiary mt-1">{parsePincodes(pincodes).valid.length} pincodes</p>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Delivery time <span className="text-error">*</span>
            </label>
            <input
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(e.target.value)}
              placeholder="1-2 days"
              maxLength={40}
              className={`${inputCls} ${errors.deliveryDays ? errCls : ""}`}
            />
            <FieldError name="deliveryDays" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Delivery charge ₹ <span className="text-error">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={charge}
              onChange={(e) => setCharge(e.target.value)}
              className={`${inputCls} ${errors.charge ? errCls : ""}`}
            />
            <FieldError name="charge" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Free delivery</label>
          <div className="flex gap-2 mb-2">
            {(
              [
                { v: "none", label: "Always charge" },
                { v: "above", label: "Free above an amount" },
                { v: "always", label: "Always free" },
              ] as { v: FreeMode; label: string }[]
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => setFreeMode(o.v)}
                className={`px-3 h-8 rounded-pill text-xs font-medium border ${
                  freeMode === o.v ? "bg-primary text-white border-primary" : "border-divider text-text-primary"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          {freeMode === "above" && (
            <>
              <input
                type="number"
                min="1"
                inputMode="decimal"
                value={freeAbove}
                onChange={(e) => setFreeAbove(e.target.value)}
                placeholder="Order amount, e.g. 499"
                className={`${inputCls} ${errors.freeAbove ? errCls : ""}`}
              />
              <FieldError name="freeAbove" />
            </>
          )}
        </div>
        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">Deliver here</span>
          <Switch checked={active} onChange={setActive} label="Deliver here" />
        </label>
      </form>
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
      toast.error((err as Error).message || "Couldn't check it");
    }
  };

  const result = check.data;

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
        <Search className="w-4 h-4 text-text-secondary" />
        Do we deliver there?
      </h3>
      <p className="text-xs text-text-tertiary mb-3">
        Type a pincode to see if you deliver there and what the customer pays.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void onCheck();
        }}
      >
        <input
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="389001"
          inputMode="numeric"
          aria-label="Pincode"
          className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm flex-1 focus:outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={check.isPending}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 disabled:opacity-60"
        >
          {check.isPending ? "…" : "Check"}
        </button>
      </form>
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
              {result.freeAbove === "Always Free"
                ? "Free delivery"
                : result.charge != null
                  ? `${formatINR(result.charge)} delivery`
                  : "—"}
              {typeof result.freeAbove === "number" ? ` (free above ${formatINR(result.freeAbove)})` : ""} ·{" "}
              {formatDeliveryDays(result.deliveryDays)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ZonesPage() {
  const zones = useDeliveryZones();
  const { can } = useCan();
  const canWrite = can("zones:write");
  const remove = useDeleteZone();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryZone | null>(null);
  const [toDelete, setToDelete] = useState<DeliveryZone | null>(null);

  const list = zones.data ?? [];

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("Deleted");
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't delete it");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} delivery zones · {list.reduce((s, z) => s + z.pincodes.length, 0)} pincodes
        </p>
        {canWrite && (
          <button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Add an area
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          {zones.isLoading ? (
            <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading zones…
            </div>
          ) : zones.isError ? (
            <div className="bg-surface rounded-card shadow-card p-8 text-center">
              <p className="text-sm text-error mb-3">
                {(zones.error as Error)?.message || "Couldn't load delivery zones"}
              </p>
              <button
                onClick={() => zones.refetch()}
                className="border border-divider text-text-primary text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
              >
                Try again
              </button>
            </div>
          ) : list.length === 0 ? (
            <div className="bg-surface rounded-card shadow-card p-12">
              <EmptyState icon={MapPin} title="No delivery areas yet" description="Add one to set its delivery charge and how long it takes." />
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
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-text-secondary">
                    <span>{formatDeliveryDays(z.deliveryDays)}</span>
                    {z.freeAbove === "Always Free" ? (
                      <span className="text-success">Free delivery</span>
                    ) : (
                      <>
                        <span>{formatINR(z.charge)}</span>
                        {typeof z.freeAbove === "number" && (
                          <span className="text-success">Free above {formatINR(z.freeAbove)}</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <ZoneToggle zone={z} disabled={!canWrite} />
                {canWrite && (
                  <>
                    <button
                      onClick={() => {
                        setEditing(z);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit zone ${z.letter}`}
                      className="w-8 h-8 rounded-md hover:bg-surface-variant text-text-tertiary flex items-center justify-center"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setToDelete(z)}
                      aria-label={`Delete zone ${z.letter}`}
                      className="w-8 h-8 rounded-md hover:bg-error-surface text-error flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            ))
          )}
        </div>
        <div>
          <PincodeChecker />
        </div>
      </div>

      <ZoneModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        existing={list}
      />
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
