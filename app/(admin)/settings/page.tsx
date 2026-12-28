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
  { v: "general", label: "General" },
  { v: "payments", label: "Payments" },
  { v: "shipping", label: "Shipping" },
  { v: "notifications", label: "Notifications" },
  { v: "tax", label: "Tax" },
  { v: "advanced", label: "Advanced" },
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
  { v: "both", label: "Accept both", help: "Customers choose COD or online payment." },
  { v: "prepaid_only", label: "Prepaid only", help: "Every order must be paid online. COD is hidden in the app." },
  { v: "cod_only", label: "COD only", help: "Online payment is hidden. All orders are cash on delivery." },
];

const GST_RATES = [0, 5, 12, 18, 28];

const DELIVERY_MODES: { v: DeliveryChargeMode; label: string; help: string }[] = [
  {
    v: "weight",
    label: "By weight and state",
    help: "Order weight (product weight × qty) × the per-kg rate for the customer's state.",
  },
  { v: "flat", label: "Flat fee", help: "The same fee on every order, whatever the weight or state." },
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
      <p className="text-[11px] uppercase tracking-wide text-text-tertiary font-medium mb-1.5">
        What the customer pays (below the free-delivery threshold)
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
  { v: "off", label: "Manually", help: "Only when you press “Create shipment” on the order page." },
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
  return children ? <p className="text-[11px] text-text-tertiary mt-1">{children}</p> : null;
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
        {description && <p className="text-[11.5px] text-text-tertiary mt-0.5">{description}</p>}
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
        className="border border-divider text-text-secondary text-xs rounded-button h-8 px-3 hover:bg-surface"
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
      className="border border-divider text-text-secondary text-sm rounded-button h-10 px-4 hover:bg-surface-variant disabled:opacity-50 inline-flex items-center gap-2"
    >
      {pending && <Loader2 className="w-4 h-4 animate-spin" />}
      {pending ? "Testing…" : label}
    </button>
  );
}

const SERVER_ENV_NOTE = "Credentials are environment variables on the server (Render → Environment), not stored here.";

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
      <div className="bg-surface rounded-card shadow-card p-6 max-w-4xl">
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
              className={`relative px-4 py-2 rounded-pill text-sm font-medium transition-colors ${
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

      <div className="bg-surface rounded-card shadow-card p-6 max-w-4xl">
        {!canWrite && (
          <p className="text-xs text-text-secondary bg-surface-variant rounded-input px-3 py-2 mb-4">
            You can view these settings but not change them. Ask a Super Admin for the
            &ldquo;settings:write&rdquo; permission.
          </p>
        )}
        {/* A read-only role sees the same form with every control disabled. */}
        <fieldset disabled={!canWrite} className="min-w-0 border-0 p-0 m-0">
        {tab === "general" && (
          <div className="space-y-4">
            <Field
              label="Store Name"
              value={draft.general?.storeName ?? ""}
              onChange={(v) => merge("general", { storeName: v })}
              maxLength={80}
              hint="Shown in emails and on the invoice."
            />
            <Field
              label="Legal Name"
              value={draft.general?.legalName ?? ""}
              onChange={(v) => merge("general", { legalName: v })}
              maxLength={120}
              hint="Registered entity on the GST invoice — not the brand name."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Store Email"
                type="email"
                value={draft.general?.storeEmail ?? ""}
                onChange={(v) => merge("general", { storeEmail: v })}
                hint="Printed on invoices; receives the daily digest and low-stock alerts."
              />
              <Field
                label="Store Phone"
                value={draft.general?.storePhone ?? ""}
                onChange={(v) => merge("general", { storePhone: v })}
                maxLength={30}
                hint="Printed on invoices and in the support line."
              />
            </div>
            <Field
              label="Short Address"
              value={draft.general?.storeAddress ?? ""}
              onChange={(v) => merge("general", { storeAddress: v })}
              maxLength={200}
              hint="One-line address, used when the invoice address below is empty."
            />
            <TextArea
              label="Invoice Address (one line per row, max 4)"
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
              hint="Exactly as it should print under the seller name on every invoice."
            />
            <Field
              label="Authorised Signatory"
              value={draft.general?.authorisedSignatory ?? ""}
              onChange={(v) => merge("general", { authorisedSignatory: v })}
              maxLength={80}
              hint="Name printed above the signature line on invoices."
            />
            <p className="text-[11.5px] text-text-tertiary">
              Currency is INR and all times use India Standard Time (Asia/Kolkata); both are fixed by the payment
              gateway and the scheduler.
            </p>
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-text-primary">Order acceptance</p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5 mb-3">
                Controls which payment methods the mobile app offers at checkout. The server rejects any order that
                uses a method disabled here.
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
                      <p className="text-[11.5px] text-text-tertiary leading-snug">{m.help}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wide text-text-tertiary font-medium mb-1">
                App checkout will show
              </p>
              <p className="text-sm text-text-primary">{checkoutPreview}</p>
            </div>

            {!onlineWorks && !codWorks && (
              <Warning>
                With these settings <b>no payment method is available</b> and customers cannot place orders. Turn on
                Razorpay or switch the mode to allow COD.
              </Warning>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumField
                label="COD minimum order (₹)"
                value={draft.payments?.codMinOrder}
                onChange={(v) => merge("payments", { codMinOrder: Math.round(v) })}
                hint="0 for no minimum"
                disabled={codFieldsDisabled}
              />
              <NumField
                label="COD maximum order (₹)"
                value={draft.payments?.codMaxOrder}
                onChange={(v) => merge("payments", { codMaxOrder: Math.round(v) })}
                hint="0 for no ceiling"
                disabled={codFieldsDisabled}
              />
            </div>

            <Field
              label="Message shown when COD is unavailable"
              value={draft.payments?.codDisabledMessage ?? ""}
              onChange={(v) => merge("payments", { codDisabledMessage: v })}
              maxLength={300}
              hint="Shown to the customer verbatim in the app."
            />
            <Field
              label="Message shown when online payment is unavailable"
              value={draft.payments?.onlineDisabledMessage ?? ""}
              onChange={(v) => merge("payments", { onlineDisabledMessage: v })}
              maxLength={300}
              hint="Shown when the mode is COD only or Razorpay is switched off."
            />
            <TextArea
              label="Pincodes where COD is not offered"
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
              label="Online payment (Razorpay) enabled"
              description="Turn off to hide online payment at checkout, even in 'Accept both' mode."
              on={razorpayOn}
              onChange={(v) => merge("payments", { razorpayEnabled: v })}
            />
            {integrations && (
              <div className="rounded-card border border-divider px-3.5 py-2.5">
                <StatusRow
                  label="Razorpay credentials"
                  ok={integrations.razorpay.configured}
                  detail={
                    integrations.razorpay.configured
                      ? `${integrations.razorpay.keyId} · ${integrations.razorpay.mode?.toUpperCase()} mode`
                      : null
                  }
                />
                <p className="text-[11px] text-text-tertiary mt-1">{SERVER_ENV_NOTE}</p>
              </div>
            )}
            {integrations?.razorpay.mode === "test" && (
              <Warning>Razorpay is in <b>TEST</b> mode — customers cannot make real payments.</Warning>
            )}
            <div className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wide text-text-tertiary font-medium mb-1">
                Payment webhook
              </p>
              <p className="text-[12px] text-text-secondary mb-1.5">
                In Razorpay → Settings → Webhooks (live and test mode), the webhook URL must be exactly this. If the
                backend has moved to a new address, update it there too, or paid orders will not be confirmed
                automatically:
              </p>
              <CopyUrl url={`${API_BASE_URL}/webhooks/razorpay`} />
              <p className="text-[11px] text-text-tertiary mt-1.5">
                Use the same secret as RAZORPAY_WEBHOOK_SECRET (or RAZORPAY_TEST_WEBHOOK_SECRET for test mode).
              </p>
            </div>
            <TestButton
              label="Test Razorpay"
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
                      <p className="text-[11.5px] text-text-tertiary leading-snug">{m.help}</p>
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
                    label="Round weight up to (kg)"
                    step={0.1}
                    value={draft.shipping?.weightSlabKg}
                    onChange={(v) => merge("shipping", { weightSlabKg: v })}
                    hint="Couriers bill in slabs: with 0.5, a 1.2 kg order is charged as 1.5 kg. 0 = exact weight."
                  />
                  <NumField
                    label="Default product weight (kg)"
                    step={0.1}
                    value={draft.shipping?.defaultProductWeightKg}
                    onChange={(v) => merge("shipping", { defaultProductWeightKg: v })}
                    hint="Used for products whose weight hasn't been entered."
                  />
                </div>
                <DeliveryExample shipping={draft.shipping} homeState={homeState} />
              </>
            ) : (
              <NumField
                label="Delivery Fee (₹)"
                value={draft.shipping?.deliveryFee}
                onChange={(v) => merge("shipping", { deliveryFee: v })}
                hint="Same fee on every order below the free-delivery threshold, whatever the weight or state."
              />
            )}
            <NumField
              label="Free Delivery Above (₹)"
              value={draft.shipping?.freeShippingThreshold}
              onChange={(v) => merge("shipping", { freeShippingThreshold: v })}
              hint="Orders at or above this subtotal ship free. 0 = no free delivery."
            />

            <div className="pt-3 border-t border-divider">
              <p className="text-sm font-semibold text-text-primary">Shiprocket</p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5">
                Books couriers, assigns AWBs and keeps order status in sync with the courier.
              </p>
            </div>
            <Toggle
              label="Shiprocket integration"
              description="Master switch. Off: nothing is booked or synced automatically (manual buttons still work)."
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
                  hint="Use an API user: Shiprocket → Settings → API → Configure."
                />
                <Field
                  label={saved.shipping?.shiprocketPasswordSet ? "Password (saved — type to replace)" : "Shiprocket password"}
                  type="password"
                  value={draft.shipping?.shiprocketPassword ?? ""}
                  onChange={(v) => merge("shipping", { shiprocketPassword: v || undefined })}
                  placeholder={saved.shipping?.shiprocketPasswordSet ? "••••••••" : ""}
                  hint="Stored encrypted. Never shown again."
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
                    className="border border-divider text-error text-sm rounded-button h-10 px-4 hover:bg-error-surface"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            </div>

            <div>
              <Label>Pickup location</Label>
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
              <Label>Book the shipment automatically</Label>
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
                      <p className="text-[11.5px] text-text-tertiary leading-snug">{t.help}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <Toggle
              label="Assign courier & AWB automatically"
              description="Shiprocket picks its recommended courier and issues the tracking number right after booking."
              on={draft.shipping?.autoAssignAwb ?? true}
              onChange={(v) => merge("shipping", { autoAssignAwb: v })}
            />
            <Toggle
              label="Schedule pickup automatically"
              description="Ask the courier to collect as soon as the AWB is assigned. Leave off if you pack later in the day."
              on={draft.shipping?.autoSchedulePickup ?? false}
              onChange={(v) => merge("shipping", { autoSchedulePickup: v })}
            />
            <Toggle
              label="Sync tracking every 30 minutes"
              description="Moves orders to Shipped / Out for Delivery / Delivered from courier scans and notifies the customer."
              on={draft.shipping?.autoSyncTracking ?? true}
              onChange={(v) => merge("shipping", { autoSyncTracking: v })}
            />
            <Toggle
              label="Cancel on Shiprocket when an order is cancelled"
              on={draft.shipping?.cancelOnShiprocket ?? true}
              onChange={(v) => merge("shipping", { cancelOnShiprocket: v })}
            />

            <div>
              <Label>Default parcel (sent with every shipment)</Label>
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
              <Hint>Couriers bill on the greater of actual and volumetric weight (L×B×H ÷ 5000).</Hint>
            </div>

            <div className="rounded-card border border-divider bg-surface-variant px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wide text-text-tertiary font-medium mb-1">
                Instant tracking updates (optional)
              </p>
              <p className="text-[12px] text-text-secondary mb-1.5">
                In Shiprocket → Settings → API → Webhooks, add this URL so status changes arrive instantly instead of
                on the 30-minute sync:
              </p>
              <CopyUrl url={`${API_BASE_URL}/webhooks/shiprocket`} />
              <p className="text-[11px] text-text-tertiary mt-1.5">
                If SHIPROCKET_WEBHOOK_SECRET is set on the server, enter the same value as the webhook token.
              </p>
            </div>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-4">
            <Toggle
              label="Order confirmation email"
              description="Email the customer an order summary when a COD order is placed or an online payment succeeds."
              on={draft.notifications?.orderConfirmationEmail ?? true}
              onChange={(v) => merge("notifications", { orderConfirmationEmail: v })}
            />
            <Toggle
              label="Low stock alert email"
              description={`Email ${saved.general?.storeEmail || "the store email"} when a product reaches its low-stock threshold (once per product per day).`}
              on={draft.notifications?.lowStockAlertEmail ?? true}
              onChange={(v) => merge("notifications", { lowStockAlertEmail: v })}
            />
            <p className="text-[11.5px] text-text-tertiary">
              Order status push notifications (confirmed, shipped, delivered, returns) are always sent; customers
              control them from the app&apos;s notification settings.
            </p>
            {integrations && (
              <div className="rounded-card border border-divider px-3.5 py-2.5">
                <StatusRow label="Email delivery" ok={integrations.mail.configured} />
                <StatusRow label="Push notifications (Firebase)" ok={integrations.push.configured} />
                <p className="text-[11px] text-text-tertiary mt-1">{SERVER_ENV_NOTE}</p>
              </div>
            )}
            <div className="pt-3 border-t border-divider">
              <p className="text-[11.5px] text-text-tertiary mb-3">
                Sign-in codes are delivered by email, so customers cannot log in at all if email is broken.
              </p>
              <TestButton
                label="Test email connection"
                pending={testSmtp.isPending}
                onClick={() => handleTest(() => testSmtp.mutateAsync())}
              />
            </div>
          </div>
        )}

        {tab === "tax" && (
          <div className="space-y-4">
            <Toggle
              label="GST enabled"
              description="Off: invoices are issued as a plain INVOICE without GSTIN."
              on={draft.tax?.gstEnabled ?? true}
              onChange={(v) => merge("tax", { gstEnabled: v })}
            />
            <Field
              label="GSTIN"
              value={draft.tax?.gstNumber ?? ""}
              onChange={(v) => merge("tax", { gstNumber: v.toUpperCase().replace(/\s/g, "") })}
              maxLength={15}
              placeholder="24ABCDE1234F1Z5"
              disabled={draft.tax?.gstEnabled === false}
              hint="15 characters. Invoices say TAX INVOICE only when GST is on and a GSTIN is set."
            />
            {draft.tax?.gstEnabled !== false && !draft.tax?.gstNumber && (
              <Warning>No GSTIN set — invoices will be issued as a plain INVOICE until you add one.</Warning>
            )}
            <Field
              label="Home state"
              value={draft.tax?.homeState ?? ""}
              onChange={(v) => merge("tax", { homeState: v })}
              placeholder="Gujarat"
              hint="The state your GSTIN is registered in. Orders delivered here show CGST + SGST; every other state shows IGST at the same total rate. Also picks the in-state delivery rate."
            />
            <div>
              <Label>Default GST Rate</Label>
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
              <Hint>Applied on invoices to products that don&apos;t carry their own GST rate.</Hint>
            </div>
          </div>
        )}

        {tab === "advanced" && (
          <div className="space-y-4">
            <Toggle
              label="Maintenance Mode"
              description="The app shows a maintenance screen on launch and the server refuses new orders."
              on={draft.general?.maintenanceMode ?? false}
              onChange={(v) => merge("general", { maintenanceMode: v })}
            />
            <Field
              label="Maintenance message"
              value={draft.general?.maintenanceMessage ?? ""}
              onChange={(v) => merge("general", { maintenanceMessage: v })}
              maxLength={300}
              hint="Shown to customers while maintenance mode is on."
            />
            {draft.general?.maintenanceMode && (
              <Warning>Customers cannot open the app or place orders while this is on.</Warning>
            )}
            <div className="pt-1 border-t border-divider" />
            <Toggle
              label="Audit log enabled"
              description="Records every admin action. Changes to settings are always recorded."
              on={draft.advanced?.auditLogEnabled ?? true}
              onChange={(v) => merge("advanced", { auditLogEnabled: v })}
            />
            <NumField
              label="API rate limit (requests per minute, per IP address)"
              value={draft.advanced?.apiRateLimit}
              onChange={(v) => merge("advanced", { apiRateLimit: Math.round(v) })}
              min={30}
              hint="Minimum 30. Requests above this get a 'too many requests' error for the rest of the minute."
            />
          </div>
        )}

        </fieldset>

        {canWrite && (
        <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-divider">
          {dirty && <span className="text-xs text-text-tertiary mr-auto">Unsaved changes</span>}
          {dirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="border border-divider text-text-secondary text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
            >
              Discard
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={update.isPending || !dirty}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 flex items-center gap-2 disabled:opacity-60"
          >
            {update.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {update.isPending ? "Saving…" : `Save ${TABS.find((t) => t.v === tab)?.label}`}
          </button>
        </div>
        )}
      </div>
    </div>
  );
}
