"use client";

import { useEffect, useMemo, useState } from "react";
import { FormSkeleton, QueryError } from "@/components/shared/query-error";
import { AlertTriangle, CheckCircle2, Loader2, Save, XCircle } from "lucide-react";
import { useCan } from "@/lib/hooks/use-can";
import toast from "react-hot-toast";

import {
  AdminSettings,
  DeliveryChargeMode,
  IntegrationStatus,
  PaymentMode,
  SettingsSection,
  ShipmentTrigger,
  useShiprocketPickupLocations,
  useAdminSettings,
  useTestRazorpay,
  useTestShiprocket,
  useTestSmtp,
  useUpdateAdminSettings,
} from "@/lib/api/settings";
import { Switch } from "@/components/shared/switch";
import { API_BASE_URL } from "@/lib/api/config";

type Tab = "general" | "payments" | "shipping" | "notifications" | "tax" | "advanced";

const TABS: { v: Tab; label: string }[] = [
  { v: "general", label: "My shop" },
  { v: "payments", label: "Payments" },
  { v: "shipping", label: "Delivery" },
  { v: "notifications", label: "Emails" },
  { v: "tax", label: "GST" },
  { v: "advanced", label: "Close the shop" },
];

/**
 * Which stored fields each tab edits. Saving a tab sends only the fields in
 * this list that differ from what the server returned — never the whole
 * section. Sending everything back is what used to re-submit legacy keys
 * (`codEnabled`, `codLimit`) and fail validation.
 */
const TAB_FIELDS: Record<Tab, { section: SettingsSection; keys: string[] }[]> = {
  general: [
    {
      section: "general",
      keys: ["storeName", "legalName", "storeEmail", "storePhone", "storeAddress", "addressLines", "authorisedSignatory"],
    },
  ],
  payments: [
    {
      section: "payments",
      keys: ["mode", "codMinOrder", "codMaxOrder", "codDisabledMessage", "onlineDisabledMessage", "codBlockedPincodes", "razorpayEnabled"],
    },
  ],
  shipping: [
    {
      section: "shipping",
      keys: [
        "chargeMode",
        "deliveryFee",
        "ratePerKgInState",
        "ratePerKgOutOfState",
        "weightSlabKg",
        "defaultProductWeightKg",
        "freeShippingThreshold",
        "shiprocketEnabled",
        "shiprocketEmail",
        "shiprocketPassword",
        "pickupLocation",
        "autoCreateOn",
        "autoAssignAwb",
        "autoSchedulePickup",
        "autoSyncTracking",
        "cancelOnShiprocket",
        "parcelWeightKg",
        "parcelLengthCm",
        "parcelBreadthCm",
        "parcelHeightCm",
      ],
    },
  ],
  notifications: [{ section: "notifications", keys: ["orderConfirmationEmail", "lowStockAlertEmail"] }],
  tax: [{ section: "tax", keys: ["gstEnabled", "gstNumber", "defaultGstRate", "homeState"] }],
  advanced: [
    { section: "general", keys: ["maintenanceMode", "maintenanceMessage"] },
    { section: "advanced", keys: ["auditLogEnabled", "apiRateLimit"] },
  ],
};

const PAYMENT_MODES: { v: PaymentMode; label: string; help: string }[] = [
  { v: "both", label: "Both", help: "Customers choose cash on delivery or online payment." },
  { v: "prepaid_only", label: "Only online", help: "Every order must be paid online first." },
  { v: "cod_only", label: "Only cash on delivery", help: "Nobody can pay online." },
];

const GST_RATES = [0, 5, 12, 18, 28];

const DELIVERY_MODES: { v: DeliveryChargeMode; label: string; help: string }[] = [
  {
    v: "weight",
    label: "By weight and state",
    help: "Order weight (product weight × qty) × the per-kg rate for the customer's state.",
  },
  { v: "flat", label: "One price for everyone", help: "The same delivery charge on every order." },
];

/** Mirrors storeSettings.priceDelivery on the backend. */
function chargeFor(shipping: AdminSettings["shipping"], weightKg: number, inState: boolean) {
  const slab = shipping?.weightSlabKg ?? 0.5;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  const chargeable = slab > 0 ? r3(Math.max(1, Math.ceil(r3(weightKg / slab))) * slab) : weightKg;
  const rate = (inState ? shipping?.ratePerKgInState : shipping?.ratePerKgOutOfState) ?? 0;
  return { chargeable, fee: Math.round(chargeable * rate) };
}

function DeliveryExample({ shipping, homeState }: { shipping: AdminSettings["shipping"]; homeState: string }) {
  const rows = [1.2, 10, 20].map((kg) => ({ kg, inS: chargeFor(shipping, kg, true), outS: chargeFor(shipping, kg, false) }));
  return (
    <div className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
      <p className="text-xs uppercase tracking-wide text-text-tertiary font-medium mb-1.5">
        What the customer pays
      </p>
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="text-text-tertiary text-left">
            <th className="font-medium py-0.5">Order weight</th>
            <th className="font-medium py-0.5">Charged as</th>
            <th className="font-medium py-0.5 text-right">Within {homeState}</th>
            <th className="font-medium py-0.5 text-right">Outside {homeState}</th>
          </tr>
        </thead>
        <tbody className="text-text-primary">
          {rows.map((r) => (
            <tr key={r.kg}>
              <td className="py-0.5">{r.kg} kg</td>
              <td className="py-0.5">{r.inS.chargeable} kg</td>
              <td className="py-0.5 text-right">{inr(r.inS.fee)}</td>
              <td className="py-0.5 text-right">{inr(r.outS.fee)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SHIPMENT_TRIGGERS: { v: ShipmentTrigger; label: string; help: string }[] = [
  {
    v: "confirmed",
    label: "When I confirm the order",
    help: "Recommended. Nothing is booked until you mark the order Confirmed, so fake COD orders never reach the courier.",
  },
  {
    v: "placed",
    label: "As soon as it's placed",
    help: "COD orders immediately; online orders once payment is captured.",
  },
  { v: "off", label: "Manually", help: "Only when you press “Book a courier” on the order page." },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const get = (obj: AdminSettings, section: SettingsSection, key: string) =>
  (obj[section] as Record<string, unknown> | undefined)?.[key];

/** The changed fields of one tab, shaped as a PATCH body. Empty when clean. */
function tabPatch(tab: Tab, draft: AdminSettings, saved: AdminSettings): AdminSettings {
  const body: Record<string, Record<string, unknown>> = {};
  for (const { section, keys } of TAB_FIELDS[tab]) {
    for (const k of keys) {
      const v = get(draft, section, k);
      if (!same(v, get(saved, section, k))) (body[section] ??= {})[k] = v;
    }
  }
  return body as AdminSettings;
}

const inputCls =
  "bg-surface-variant border border-divider rounded-input px-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary disabled:cursor-not-allowed";

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-text-secondary mb-1.5">{children}</label>;
}

function Hint({ children }: { children?: React.ReactNode }) {
  return children ? <p className="text-xs text-text-tertiary mt-1">{children}</p> : null;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
  disabled,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: React.ReactNode;
  disabled?: boolean;
  maxLength?: number;
}) {
  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <Label>{label}</Label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputCls} h-11`}
      />
      <Hint>{hint}</Hint>
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  maxLength,
  hint,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  hint?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <Label>{label}</Label>
      <textarea
        aria-label={label}
        maxLength={maxLength}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputCls} py-2 resize-y`}
      />
      <Hint>{hint}</Hint>
    </div>
  );
}

/** Number input that keeps the text while typing (so "" doesn't snap to 0). */
function NumField({
  label,
  value,
  onChange,
  hint,
  disabled,
  min = 0,
  step,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  hint?: React.ReactNode;
  disabled?: boolean;
  min?: number;
  step?: number;
}) {
  const [text, setText] = useState(value != null ? String(value) : "");
  useEffect(() => {
    if (Number(text) !== value) setText(value != null ? String(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <Label>{label}</Label>
      <input
        type="number"
        aria-label={label}
        inputMode={step && step < 1 ? "decimal" : "numeric"}
        min={min}
        step={step}
        value={text}
        disabled={disabled}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(n)) onChange(n);
          else if (e.target.value === "") onChange(0);
        }}
        className={`${inputCls} h-11`}
      />
      <Hint>{hint}</Hint>
    </div>
  );
}

function Toggle({
  label,
  description,
  on,
  onChange,
}: {
  label: string;
  description?: React.ReactNode;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-text-primary">{label}</p>
        {description && <p className="text-xs text-text-tertiary mt-0.5">{description}</p>}
      </div>
      <Switch checked={on} onChange={onChange} label={label} />
    </div>
  );
}

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail?: string | null }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm py-1">
      <span className="text-text-secondary">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-medium ${ok ? "text-success" : "text-error"}`}>
        {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
        {detail ?? (ok ? "Configured" : "Not configured")}
      </span>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-card border border-warning/40 bg-warning-surface px-3.5 py-2.5 text-[12.5px] text-text-primary">
      <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

/** A server URL to paste into a third-party dashboard, with a Copy button. */
function CopyUrl({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 text-[12px] font-mono bg-surface border border-divider rounded-input px-2 py-1.5 truncate">
        {url}
      </code>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(url).then(
            () => toast.success("Webhook URL copied"),
            () => toast.error("Couldn't copy"),
          );
        }}
        className="border border-divider text-text-secondary text-xs rounded-button h-11 px-3 hover:bg-surface"
      >
        Copy
      </button>
    </div>
  );
}

function TestButton({ label, pending, onClick }: { label: string; pending: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="border border-divider text-text-secondary text-sm rounded-button h-11 px-4 hover:bg-surface-variant disabled:opacity-50 inline-flex items-center gap-2"
    >
      {pending && <Loader2 className="w-4 h-4 animate-spin" />}
      {pending ? "Testing…" : label}
    </button>
  );
}

/** Rounds to 3 decimals (chargeable-weight maths). */
const r3 = (n: number) => Math.round(n * 1000) / 1000;

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("general");
  const settings = useAdminSettings();
  const update = useUpdateAdminSettings();
  const testRzp = useTestRazorpay();
  const testShip = useTestShiprocket();
  const testSmtp = useTestSmtp();
  const { can } = useCan();
  const canWrite = can("settings:write");

  const saved: AdminSettings = useMemo(() => settings.data ?? {}, [settings.data]);
  const integrations: IntegrationStatus | undefined = settings.data?.integrations;
  const [draft, setDraft] = useState<AdminSettings>({});
  // Labels the in-state / out-of-state delivery rates.
  const homeState = (draft.tax?.homeState ?? saved.tax?.homeState ?? "").trim() || "Gujarat";
  const shiprocketConnected = integrations?.shiprocket.configured ?? false;
  const pickups = useShiprocketPickupLocations(tab === "shipping" && shiprocketConnected);

  useEffect(() => {
    if (settings.data) {
      const { integrations: _omit, ...rest } = settings.data;
      setDraft(rest);
    }
  }, [settings.data]);

  // Pincode / address-line textareas keep their raw text while typing; the
  // parsed array is what gets saved.
  const [pincodeText, setPincodeText] = useState("");
  const [addressText, setAddressText] = useState("");
  useEffect(() => {
    setPincodeText((saved.payments?.codBlockedPincodes ?? []).join(", "));
    setAddressText((saved.general?.addressLines ?? []).join("\n"));
  }, [saved]);

  const merge = (section: SettingsSection, patch: Record<string, unknown>) => {
    setDraft((prev) => ({ ...prev, [section]: { ...(prev[section] ?? {}), ...patch } }));
  };

  const dirtyTabs = useMemo(
    () => new Set(TABS.filter((t) => Object.keys(tabPatch(t.v, draft, saved)).length > 0).map((t) => t.v)),
    [draft, saved],
  );

  const mode: PaymentMode = draft.payments?.mode ?? "both";
  const codFieldsDisabled = mode === "prepaid_only";
  const razorpayOn = draft.payments?.razorpayEnabled ?? true;
  const razorpayConfigured = integrations?.razorpay.configured ?? true;
  const onlineWorks = mode !== "cod_only" && razorpayOn && razorpayConfigured;
  const codWorks = mode !== "prepaid_only";

  const checkoutPreview = (() => {
    const max = draft.payments?.codMaxOrder ?? 0;
    const min = draft.payments?.codMinOrder ?? 0;
    const online = onlineWorks ? "Online ✓" : "Online ✗ hidden";
    if (!codWorks) return `${online} · COD ✗ hidden`;
    const limits = [min > 0 ? `min ${inr(min)}` : null, max > 0 ? `max ${inr(max)}` : null].filter(Boolean);
    return `${online} · COD ✓${limits.length ? ` (${limits.join(", ")})` : ""}`;
  })();

  const invalidPincodes = pincodeText
    .split(/[\s,]+/)
    .filter(Boolean)
    .filter((p) => !/^\d{6}$/.test(p));

  const handleSave = async () => {
    if (tab === "payments" && invalidPincodes.length) {
      toast.error(`Invalid pincode(s): ${invalidPincodes.slice(0, 5).join(", ")}`);
      return;
    }
    const body = tabPatch(tab, draft, saved);
    if (!Object.keys(body).length) {
      toast("No changes to save");
      return;
    }
    try {
      await update.mutateAsync(body);
      toast.success(`${TABS.find((t) => t.v === tab)?.label} settings saved`);
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  };

  const handleDiscard = () => {
    const { integrations: _omit, ...rest } = saved as AdminSettings & { integrations?: unknown };
    setDraft(rest);
    setPincodeText((saved.payments?.codBlockedPincodes ?? []).join(", "));
    setAddressText((saved.general?.addressLines ?? []).join("\n"));
  };

  const handleTest = async (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) => {
    try {
      const r = await fn();
      if (r.ok) toast.success(r.message ?? "OK");
      else toast.error(r.error ?? "Test failed");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  if (settings.isLoading) {
    // A skeleton in the shape of the form reads as "nearly there" rather than
    // the bare "Loading settings…" line, which looked stuck on a cold start.
    return (
      <div className="bg-surface rounded-card shadow-card p-4 lg:p-6 max-w-4xl">
        <FormSkeleton fields={7} />
      </div>
    );
  }

  if (settings.isError) {
    return (
      <div className="bg-surface rounded-card shadow-card max-w-4xl">
        <QueryError
          title="Couldn't load settings"
          detail={(settings.error as Error)?.message}
          onRetry={() => settings.refetch()}
          retrying={settings.isFetching}
        />
      </div>
    );
  }

  const dirty = dirtyTabs.has(tab);

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-4 -mt-2 flex-wrap">
        {TABS.map((t) => {
          const active = tab === t.v;
          return (
            <button
              key={t.v}
              onClick={() => setTab(t.v)}
              className={`relative h-11 px-4 rounded-pill text-sm font-medium transition-colors ${
                active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {t.label}
              {dirtyTabs.has(t.v) && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-background" title="Unsaved changes" />
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-surface rounded-card shadow-card p-4 lg:p-6 max-w-4xl">
        {!canWrite && (
          <p className="text-xs text-text-secondary bg-surface-variant rounded-input px-3 py-2 mb-4">
            You can see these settings but not change them. Ask the owner if you need to.
          </p>
        )}
        {/* A read-only role sees the same form with every control disabled. */}
        <fieldset disabled={!canWrite} className="min-w-0 border-0 p-0 m-0">
        {tab === "general" && (
          <div className="space-y-4">
            <Field
              label="Shop name"
              value={draft.general?.storeName ?? ""}
              onChange={(v) => merge("general", { storeName: v })}
              maxLength={80}
              hint="On emails and bills."
            />
            <Field
              label="Registered name"
              value={draft.general?.legalName ?? ""}
              onChange={(v) => merge("general", { legalName: v })}
              maxLength={120}
              hint="As on your GST certificate. It is printed on bills."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Shop email"
                type="email"
                value={draft.general?.storeEmail ?? ""}
                onChange={(v) => merge("general", { storeEmail: v })}
                hint="On bills. You also get the daily summary and stock warnings here."
              />
              <Field
                label="Shop phone"
                value={draft.general?.storePhone ?? ""}
                onChange={(v) => merge("general", { storePhone: v })}
                maxLength={30}
                hint="On bills, and for customers who need help."
              />
            </div>
            <Field
              label="Short address"
              value={draft.general?.storeAddress ?? ""}
              onChange={(v) => merge("general", { storeAddress: v })}
              maxLength={200}
              hint="Used only when the address below is empty."
            />
            <TextArea
              label="Address on bills (up to 4 lines)"
              value={addressText}
              rows={3}
              onChange={(v) => {
                setAddressText(v);
                merge("general", {
                  addressLines: v
                    .split("\n")
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .slice(0, 4),
                });
              }}
              hint="Printed on bills exactly like this."
            />
            <Field
              label="Who signs the bills?"
              value={draft.general?.authorisedSignatory ?? ""}
              onChange={(v) => merge("general", { authorisedSignatory: v })}
              maxLength={80}
              hint="This name is printed above the signature."
            />
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-text-primary">How can customers pay?</p>
              <p className="text-xs text-text-tertiary mt-0.5 mb-3">
                The app offers only what you choose here.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_MODES.map((m) => {
                  const active = mode === m.v;
                  return (
                    <button
                      key={m.v}
                      type="button"
                      onClick={() => merge("payments", { mode: m.v })}
                      className={`text-left rounded-card border p-3.5 transition-colors ${
                        active ? "border-accent bg-accent/5" : "border-divider bg-surface-variant hover:border-text-tertiary"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${
                            active ? "border-accent bg-accent" : "border-divider"
                          }`}
                        />
                        <span className="text-sm font-semibold text-text-primary">{m.label}</span>
                      </div>
                      <p className="text-xs text-text-tertiary leading-snug">{m.help}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <p className="text-xs uppercase tracking-wide text-text-tertiary font-medium mb-1">
                Customers will see
              </p>
              <p className="text-sm text-text-primary">{checkoutPreview}</p>
            </div>

            {!onlineWorks && !codWorks && (
              <Warning>
                Like this <b>nobody can order</b>: online payment is off, and cash on delivery is not allowed. Turn one
                of them on.
              </Warning>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumField
                label="Cash on delivery: smallest order (₹)"
                value={draft.payments?.codMinOrder}
                onChange={(v) => merge("payments", { codMinOrder: Math.round(v) })}
                hint="0 = any amount"
                disabled={codFieldsDisabled}
              />
              <NumField
                label="Cash on delivery: biggest order (₹)"
                value={draft.payments?.codMaxOrder}
                onChange={(v) => merge("payments", { codMaxOrder: Math.round(v) })}
                hint="0 = any amount"
                disabled={codFieldsDisabled}
              />
            </div>

            <Field
              label="What to tell customers when they can't pay cash"
              value={draft.payments?.codDisabledMessage ?? ""}
              onChange={(v) => merge("payments", { codDisabledMessage: v })}
              maxLength={300}
              hint="They see exactly these words."
            />
            <Field
              label="What to tell customers when they can't pay online"
              value={draft.payments?.onlineDisabledMessage ?? ""}
              onChange={(v) => merge("payments", { onlineDisabledMessage: v })}
              maxLength={300}
              hint="They see exactly these words."
            />
            <TextArea
              label="Pincodes without cash on delivery"
              value={pincodeText}
              rows={2}
              disabled={codFieldsDisabled}
              placeholder="e.g. 389001, 389002"
              onChange={(v) => {
                setPincodeText(v);
                merge("payments", {
                  codBlockedPincodes: Array.from(new Set(v.split(/[\s,]+/).filter((p) => /^\d{6}$/.test(p)))),
                });
              }}
              hint={
                invalidPincodes.length ? (
                  <span className="text-error">Not 6-digit pincodes: {invalidPincodes.slice(0, 5).join(", ")}</span>
                ) : (
                  "Separate with commas or new lines. Customers at these pincodes must pay online."
                )
              }
            />

            <div className="pt-1 border-t border-divider" />
            <Toggle
              label="Online payment is on"
              description="Turn off if online payment has a problem. Customers can then only pay cash."
              on={razorpayOn}
              onChange={(v) => merge("payments", { razorpayEnabled: v })}
            />
            {integrations && (
              <div className="rounded-card border border-divider px-3.5 py-2.5">
                <StatusRow
                  label="Connected to Razorpay"
                  ok={integrations.razorpay.configured}
                  detail={
                    integrations.razorpay.configured
                      ? `${integrations.razorpay.keyId} · ${integrations.razorpay.mode?.toUpperCase()} mode`
                      : null
                  }
                />
              </div>
            )}
            {integrations?.razorpay.mode === "test" && (
              <Warning>Online payment is only being tested. Customers can&apos;t pay real money yet.</Warning>
            )}
            <details className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <summary className="text-sm text-text-secondary cursor-pointer min-h-7">For the developer: payment webhook</summary>
              <p className="text-[12px] text-text-secondary mb-1.5">
                In Razorpay → Settings → Webhooks (live and test mode), the webhook URL must be exactly this. If the
                backend has moved to a new address, update it there too, or paid orders will not be confirmed
                automatically:
              </p>
              <CopyUrl url={`${API_BASE_URL}/webhooks/razorpay`} />
              <p className="text-xs text-text-tertiary mt-1.5">
                Use the same secret as RAZORPAY_WEBHOOK_SECRET (or RAZORPAY_TEST_WEBHOOK_SECRET for test mode).
              </p>
            </details>
            <TestButton
              label="Check that online payment works"
              pending={testRzp.isPending}
              onClick={() => handleTest(() => testRzp.mutateAsync())}
            />
          </div>
        )}

        {tab === "shipping" && (
          <div className="space-y-4">
            <div>
              <Label>Delivery charge to customer</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DELIVERY_MODES.map((m) => {
                  const active = (draft.shipping?.chargeMode ?? "weight") === m.v;
                  return (
                    <button
                      key={m.v}
                      type="button"
                      onClick={() => merge("shipping", { chargeMode: m.v })}
                      className={`text-left rounded-card border p-3 transition-colors ${
                        active ? "border-accent bg-accent/5" : "border-divider bg-surface-variant hover:border-text-tertiary"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${
                            active ? "border-accent bg-accent" : "border-divider"
                          }`}
                        />
                        <span className="text-sm font-semibold text-text-primary">{m.label}</span>
                      </div>
                      <p className="text-xs text-text-tertiary leading-snug">{m.help}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {(draft.shipping?.chargeMode ?? "weight") === "weight" ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <NumField
                    label={`Rate per kg — within ${homeState} (₹)`}
                    value={draft.shipping?.ratePerKgInState}
                    onChange={(v) => merge("shipping", { ratePerKgInState: v })}
                    hint={`Delivery addresses in ${homeState}.`}
                  />
                  <NumField
                    label={`Rate per kg — outside ${homeState} (₹)`}
                    value={draft.shipping?.ratePerKgOutOfState}
                    onChange={(v) => merge("shipping", { ratePerKgOutOfState: v })}
                    hint="Every other state."
                  />
                  <NumField
                    label="Round the weight up to (kg)"
                    step={0.1}
                    value={draft.shipping?.weightSlabKg}
                    onChange={(v) => merge("shipping", { weightSlabKg: v })}
                    hint="With 0.5, an order of 1.2 kg counts as 1.5 kg. 0 = the exact weight."
                  />
                  <NumField
                    label="When a product has no weight, use (kg)"
                    step={0.1}
                    value={draft.shipping?.defaultProductWeightKg}
                    onChange={(v) => merge("shipping", { defaultProductWeightKg: v })}
                    hint="Better: fill in the weight on the product."
                  />
                </div>
                <DeliveryExample shipping={draft.shipping} homeState={homeState} />
              </>
            ) : (
              <NumField
                label="Delivery charge (₹)"
                value={draft.shipping?.deliveryFee}
                onChange={(v) => merge("shipping", { deliveryFee: v })}
                hint="On every order that is not free."
              />
            )}
            <NumField
              label="Free delivery from (₹)"
              value={draft.shipping?.freeShippingThreshold}
              onChange={(v) => merge("shipping", { freeShippingThreshold: v })}
              hint="Orders of this much or more are delivered free. 0 = never free."
            />

            <div className="pt-3 border-t border-divider">
              <p className="text-sm font-semibold text-text-primary">Courier (Shiprocket)</p>
              <p className="text-xs text-text-tertiary mt-0.5">
                Books couriers for you and tells customers where their parcel is.
              </p>
            </div>
            <Toggle
              label="Use Shiprocket"
              description="Off: nothing is booked by itself."
              on={draft.shipping?.shiprocketEnabled ?? true}
              onChange={(v) => merge("shipping", { shiprocketEnabled: v })}
            />

            <div className="rounded-card border border-divider p-3.5 space-y-3">
              {integrations && (
                <StatusRow
                  label="Account"
                  ok={shiprocketConnected}
                  detail={
                    shiprocketConnected
                      ? `${integrations.shiprocket.account}${integrations.shiprocket.source === "env" ? " (server environment)" : ""}`
                      : null
                  }
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label="Shiprocket login email"
                  type="email"
                  value={draft.shipping?.shiprocketEmail ?? ""}
                  onChange={(v) => merge("shipping", { shiprocketEmail: v })}
                  placeholder="you@business.com"
                  hint="In Shiprocket: Settings → API → Configure."
                />
                <Field
                  label={saved.shipping?.shiprocketPasswordSet ? "Password (saved — type to replace)" : "Shiprocket password"}
                  type="password"
                  value={draft.shipping?.shiprocketPassword ?? ""}
                  onChange={(v) => merge("shipping", { shiprocketPassword: v || undefined })}
                  placeholder={saved.shipping?.shiprocketPasswordSet ? "••••••••" : ""}
                  hint="Kept safe. Nobody can see it again."
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <TestButton
                  label={draft.shipping?.shiprocketPassword ? "Test these details" : "Test connection"}
                  pending={testShip.isPending}
                  onClick={() =>
                    handleTest(() =>
                      testShip.mutateAsync(
                        draft.shipping?.shiprocketEmail && draft.shipping?.shiprocketPassword
                          ? { email: draft.shipping.shiprocketEmail, password: draft.shipping.shiprocketPassword }
                          : undefined,
                      ),
                    )
                  }
                />
                {saved.shipping?.shiprocketPasswordSet && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("Remove the saved Shiprocket login? Automatic booking stops unless server credentials are set.")) return;
                      try {
                        await update.mutateAsync({ shipping: { shiprocketDisconnect: true } });
                        toast.success("Shiprocket login removed");
                      } catch (err) {
                        toast.error((err as Error).message);
                      }
                    }}
                    className="border border-divider text-error text-sm rounded-button h-11 px-4 hover:bg-error-surface"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            </div>

            <div>
              <Label>Where does the courier collect?</Label>
              {shiprocketConnected && pickups.data?.ok && pickups.data.locations.length > 0 ? (
                <select
                  value={draft.shipping?.pickupLocation ?? ""}
                  onChange={(e) => merge("shipping", { pickupLocation: e.target.value })}
                  className={`${inputCls} h-11`}
                >
                  <option value="">Account default</option>
                  {pickups.data.locations.map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name}
                      {l.primary ? " (primary)" : ""} — {l.address}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={draft.shipping?.pickupLocation ?? ""}
                  onChange={(e) => merge("shipping", { pickupLocation: e.target.value })}
                  placeholder="Primary"
                  className={`${inputCls} h-11`}
                />
              )}
              <Hint>
                {pickups.isLoading
                  ? "Loading pickup addresses from Shiprocket…"
                  : pickups.data && !pickups.data.ok
                    ? `Couldn't load pickup addresses: ${pickups.data.error}`
                    : "The warehouse address couriers collect from, exactly as named in Shiprocket."}
              </Hint>
            </div>

            <div>
              <Label>When should the courier be booked?</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SHIPMENT_TRIGGERS.map((t) => {
                  const active = (draft.shipping?.autoCreateOn ?? "confirmed") === t.v;
                  return (
                    <button
                      key={t.v}
                      type="button"
                      onClick={() => merge("shipping", { autoCreateOn: t.v })}
                      className={`text-left rounded-card border p-3 transition-colors ${
                        active ? "border-accent bg-accent/5" : "border-divider bg-surface-variant hover:border-text-tertiary"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${
                            active ? "border-accent bg-accent" : "border-divider"
                          }`}
                        />
                        <span className="text-sm font-semibold text-text-primary">{t.label}</span>
                      </div>
                      <p className="text-xs text-text-tertiary leading-snug">{t.help}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <Toggle
              label="Let Shiprocket choose the courier"
              description="You get the tracking number right away."
              on={draft.shipping?.autoAssignAwb ?? true}
              onChange={(v) => merge("shipping", { autoAssignAwb: v })}
            />
            <Toggle
              label="Ask the courier to come by itself"
              description="Leave it off if you pack later in the day."
              on={draft.shipping?.autoSchedulePickup ?? false}
              onChange={(v) => merge("shipping", { autoSchedulePickup: v })}
            />
            <Toggle
              label="Follow parcels by itself"
              description="Every 30 minutes. Orders change to Sent and Delivered without you, and the customer is told."
              on={draft.shipping?.autoSyncTracking ?? true}
              onChange={(v) => merge("shipping", { autoSyncTracking: v })}
            />
            <Toggle
              label="Cancel the courier when an order is cancelled"
              on={draft.shipping?.cancelOnShiprocket ?? true}
              onChange={(v) => merge("shipping", { cancelOnShiprocket: v })}
            />

            <div>
              <Label>Usual parcel size</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <NumField
                  label="Weight (kg)"
                  value={draft.shipping?.parcelWeightKg}
                  onChange={(v) => merge("shipping", { parcelWeightKg: v })}
                />
                <NumField
                  label="Length (cm)"
                  value={draft.shipping?.parcelLengthCm}
                  onChange={(v) => merge("shipping", { parcelLengthCm: v })}
                />
                <NumField
                  label="Breadth (cm)"
                  value={draft.shipping?.parcelBreadthCm}
                  onChange={(v) => merge("shipping", { parcelBreadthCm: v })}
                />
                <NumField
                  label="Height (cm)"
                  value={draft.shipping?.parcelHeightCm}
                  onChange={(v) => merge("shipping", { parcelHeightCm: v })}
                />
              </div>
              <Hint>Big light parcels cost more: couriers also look at the size.</Hint>
            </div>

            <details className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <summary className="text-sm text-text-secondary cursor-pointer min-h-7">For the developer: instant tracking updates</summary>
              <p className="text-[12px] text-text-secondary mb-1.5">
                In Shiprocket → Settings → API → Webhooks, add this URL so status changes arrive instantly instead of
                on the 30-minute sync:
              </p>
              <CopyUrl url={`${API_BASE_URL}/webhooks/shiprocket`} />
              <p className="text-xs text-text-tertiary mt-1.5">
                If SHIPROCKET_WEBHOOK_SECRET is set on the server, enter the same value as the webhook token.
              </p>
            </details>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-4">
            <Toggle
              label="Email the customer about a new order"
              description="A summary of what they ordered."
              on={draft.notifications?.orderConfirmationEmail ?? true}
              onChange={(v) => merge("notifications", { orderConfirmationEmail: v })}
            />
            <Toggle
              label="Email me when stock is low"
              description={`Email ${saved.general?.storeEmail || "the store email"} when a product reaches its low-stock threshold (once per product per day).`}
              on={draft.notifications?.lowStockAlertEmail ?? true}
              onChange={(v) => merge("notifications", { lowStockAlertEmail: v })}
            />
            <p className="text-xs text-text-tertiary">
              Messages on the phone about an order (confirmed, sent, delivered) are always on.
            </p>
            {integrations && (
              <div className="rounded-card border border-divider px-3.5 py-2.5">
                <StatusRow label="Sending emails" ok={integrations.mail.configured} />
                <StatusRow label="Messages on the phone" ok={integrations.push.configured} />
              </div>
            )}
            <div className="pt-3 border-t border-divider">
              <p className="text-xs text-text-tertiary mb-3">
                Customers get their sign-in code by email. If emails don&apos;t work, they can&apos;t sign in.
              </p>
              <TestButton
                label="Check that emails work"
                pending={testSmtp.isPending}
                onClick={() => handleTest(() => testSmtp.mutateAsync())}
              />
            </div>
          </div>
        )}

        {tab === "tax" && (
          <div className="space-y-4">
            <Toggle
              label="Charge GST"
              description="Off: your bills don't show GST or your GST number."
              on={draft.tax?.gstEnabled ?? true}
              onChange={(v) => merge("tax", { gstEnabled: v })}
            />
            <Field
              label="GST number (GSTIN)"
              value={draft.tax?.gstNumber ?? ""}
              onChange={(v) => merge("tax", { gstNumber: v.toUpperCase().replace(/\s/g, "") })}
              maxLength={15}
              placeholder="24ABCDE1234F1Z5"
              disabled={draft.tax?.gstEnabled === false}
              hint="15 letters and numbers, from your GST certificate."
            />
            {draft.tax?.gstEnabled !== false && !draft.tax?.gstNumber && (
              <Warning>Without a GST number your bills are not GST bills.</Warning>
            )}
            <Field
              label="Home state"
              value={draft.tax?.homeState ?? ""}
              onChange={(v) => merge("tax", { homeState: v })}
              placeholder="Gujarat"
              hint="Where your shop is registered. Bills and delivery charges depend on it."
            />
            <div>
              <Label>Usual GST rate</Label>
              <select
                value={String(draft.tax?.defaultGstRate ?? 18)}
                onChange={(e) => merge("tax", { defaultGstRate: Number(e.target.value) })}
                className={`${inputCls} h-11`}
              >
                {GST_RATES.map((r) => (
                  <option key={r} value={r}>
                    {r}%
                  </option>
                ))}
              </select>
              <Hint>For products without their own GST rate.</Hint>
            </div>
          </div>
        )}

        {tab === "advanced" && (
          <div className="space-y-4">
            <Toggle
              label="Close the shop for now"
              description="Nobody can order in the app until you turn this off."
              on={draft.general?.maintenanceMode ?? false}
              onChange={(v) => merge("general", { maintenanceMode: v })}
            />
            <Field
              label="What should customers read?"
              value={draft.general?.maintenanceMessage ?? ""}
              onChange={(v) => merge("general", { maintenanceMessage: v })}
              maxLength={300}
              hint="For example: We are closed for Eid. Back on Monday."
            />
            {draft.general?.maintenanceMode && (
              <Warning>The shop is closed. Customers can&apos;t order while this is on.</Warning>
            )}
            <details className="rounded-card border border-divider px-3.5 py-2.5">
            <summary className="text-sm text-text-secondary cursor-pointer min-h-7">For the developer</summary>
            <div className="space-y-4 pt-3">
            <Toggle
              label="Keep a list of who changed what"
              description="Changes to these settings are always kept."
              on={draft.advanced?.auditLogEnabled ?? true}
              onChange={(v) => merge("advanced", { auditLogEnabled: v })}
            />
            <NumField
              label="Requests allowed per minute (per internet address)"
              value={draft.advanced?.apiRateLimit}
              onChange={(v) => merge("advanced", { apiRateLimit: Math.round(v) })}
              min={30}
              hint="Protects the app from misuse. At least 30."
            />
            </div>
            </details>
          </div>
        )}

        </fieldset>

        {canWrite && (
        <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-divider">
          {dirty && <span className="text-xs text-text-tertiary mr-auto">Not saved yet</span>}
          {dirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="border border-divider text-text-secondary text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={update.isPending || !dirty}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 flex items-center gap-2 disabled:opacity-60"
          >
            {update.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {update.isPending ? "Saving…" : "Save"}
          </button>
        </div>
        )}
      </div>
    </div>
  );
}
