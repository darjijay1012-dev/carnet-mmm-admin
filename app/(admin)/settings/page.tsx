"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import toast from "react-hot-toast";

import {
  AdminSettings,
  PaymentMode,
  useAdminSettings,
  useTestRazorpay,
  useTestShiprocket,
  useTestSmtp,
  useUpdateAdminSettings,
} from "@/lib/api/settings";

type Tab = "general" | "payments" | "shipping" | "notifications" | "tax" | "advanced";

const TABS: { v: Tab; label: string }[] = [
  { v: "general", label: "General" },
  { v: "payments", label: "Payments" },
  { v: "shipping", label: "Shipping" },
  { v: "notifications", label: "Notifications" },
  { v: "tax", label: "Tax" },
  { v: "advanced", label: "Advanced" },
];

const PAYMENT_MODES: { v: PaymentMode; label: string; help: string }[] = [
  { v: "both", label: "Accept both", help: "Customers choose COD or online payment." },
  {
    v: "prepaid_only",
    label: "Prepaid only",
    help: "Every order must be paid online. COD is hidden in the app.",
  },
  {
    v: "cod_only",
    label: "COD only",
    help: "Online payment is hidden. All orders are cash on delivery.",
  },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary disabled:cursor-not-allowed"
      />
      {hint && <p className="text-[11px] text-text-tertiary mt-1">{hint}</p>}
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  hint,
  disabled,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <Field
      label={label}
      value={value != null ? String(value) : ""}
      onChange={(v) => onChange(Number(v) || 0)}
      type="number"
      hint={hint}
      disabled={disabled}
    />
  );
}

function Toggle({
  label,
  description,
  on,
  onChange,
}: {
  label: string;
  description?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-text-primary">{label}</p>
        {description && <p className="text-[11.5px] text-text-tertiary mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!on)}
        className={`relative w-10 h-5 rounded-pill transition-colors flex-shrink-0 ${
          on ? "bg-accent" : "bg-surface-variant border border-divider"
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            on ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("general");
  const settings = useAdminSettings();
  const update = useUpdateAdminSettings();
  const testRzp = useTestRazorpay();
  const testShip = useTestShiprocket();
  const testSmtp = useTestSmtp();

  const [draft, setDraft] = useState<AdminSettings>({});

  const mode: PaymentMode = draft.payments?.mode ?? "both";
  const codFieldsDisabled = mode === "prepaid_only";

  // Spells out the consequence of the selected mode before the operator saves,
  // so "prepaid only" doesn't have to be verified by opening the app.
  const checkoutPreview = (() => {
    const max = draft.payments?.codMaxOrder ?? 0;
    const min = draft.payments?.codMinOrder ?? 0;
    const online = mode === "cod_only" ? "Online ✗ hidden" : "Online ✓";
    if (mode === "prepaid_only") return `${online} · COD ✗ hidden`;
    const limits = [
      min > 0 ? `min ${inr(min)}` : null,
      max > 0 ? `max ${inr(max)}` : null,
    ].filter(Boolean);
    return `${online} · COD ✓${limits.length ? ` (${limits.join(", ")})` : ""}`;
  })();

  useEffect(() => {
    if (settings.data) setDraft(settings.data);
  }, [settings.data]);

  const merge = (section: keyof AdminSettings, patch: Record<string, unknown>) => {
    setDraft((prev) => ({
      ...prev,
      [section]: { ...(prev[section] ?? {}), ...patch },
    }));
  };

  const handleSave = async () => {
    try {
      // Maintenance mode is stored under `general` on the backend but is edited
      // on the Advanced tab, so that tab has to save both sections or the
      // toggle would silently never persist.
      const body: AdminSettings =
        tab === "advanced"
          ? { advanced: draft.advanced, general: draft.general }
          : { [tab]: draft[tab] };
      await update.mutateAsync(body);
      toast.success(`${TABS.find((t) => t.v === tab)?.label} settings saved`);
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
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
    return (
      <div className="flex items-center justify-center h-64 text-text-tertiary text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading settings…
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-4 -mt-2">
        {TABS.map((t) => {
          const active = tab === t.v;
          return (
            <button
              key={t.v}
              onClick={() => setTab(t.v)}
              className={`px-4 py-2 rounded-pill text-sm font-medium transition-colors ${
                active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-surface rounded-card shadow-card p-6 max-w-4xl">
        {tab === "general" && (
          <div className="space-y-4">
            <Field
              label="Store Name"
              value={draft.general?.storeName ?? ""}
              onChange={(v) => merge("general", { storeName: v })}
            />
            <Field
              label="Legal Name"
              value={draft.general?.legalName ?? ""}
              onChange={(v) => merge("general", { legalName: v })}
              hint="Registered entity on the GST invoice — not the brand name."
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Store Email"
                value={draft.general?.storeEmail ?? ""}
                onChange={(v) => merge("general", { storeEmail: v })}
                hint="Receives the daily sales digest."
              />
              <Field
                label="Store Phone"
                value={draft.general?.storePhone ?? ""}
                onChange={(v) => merge("general", { storePhone: v })}
              />
            </div>
            <Field
              label="Address"
              value={draft.general?.storeAddress ?? ""}
              onChange={(v) => merge("general", { storeAddress: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Currency"
                value={draft.general?.currency ?? ""}
                onChange={(v) => merge("general", { currency: v })}
              />
              <Field
                label="Timezone"
                value={draft.general?.timezone ?? ""}
                onChange={(v) => merge("general", { timezone: v })}
              />
            </div>
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-text-primary">Order acceptance</p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5 mb-3">
                Controls which payment methods the mobile app offers at checkout. The server
                rejects any order that uses a method disabled here.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {PAYMENT_MODES.map((m) => {
                  const active = (draft.payments?.mode ?? "both") === m.v;
                  return (
                    <button
                      key={m.v}
                      onClick={() => merge("payments", { mode: m.v })}
                      className={`text-left rounded-card border p-3.5 transition-colors ${
                        active
                          ? "border-accent bg-accent/5"
                          : "border-divider bg-surface-variant hover:border-text-tertiary"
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

            <div className="grid grid-cols-2 gap-3">
              <NumField
                label="COD minimum order (₹)"
                value={draft.payments?.codMinOrder}
                onChange={(v) => merge("payments", { codMinOrder: v })}
                hint="0 for no minimum"
                disabled={codFieldsDisabled}
              />
              <NumField
                label="COD maximum order (₹)"
                value={draft.payments?.codMaxOrder}
                onChange={(v) => merge("payments", { codMaxOrder: v })}
                hint="0 for no ceiling"
                disabled={codFieldsDisabled}
              />
            </div>

            <Field
              label="Message shown when COD is unavailable"
              value={draft.payments?.codDisabledMessage ?? ""}
              onChange={(v) => merge("payments", { codDisabledMessage: v })}
              hint="Shown to the customer verbatim in the app."
            />

            <div className="pt-1 border-t border-divider" />
            <Toggle
              label="Razorpay enabled"
              description="Turn off to hide online payment even in 'Accept both' mode."
              on={draft.payments?.razorpayEnabled ?? false}
              onChange={(v) => merge("payments", { razorpayEnabled: v })}
            />
            <Field
              label="Razorpay Key ID"
              value={draft.payments?.razorpayKeyId ?? ""}
              onChange={(v) => merge("payments", { razorpayKeyId: v })}
            />
            <button
              onClick={() => handleTest(() => testRzp.mutateAsync())}
              disabled={testRzp.isPending}
              className="border border-divider text-text-secondary text-sm rounded-button h-10 px-4 hover:bg-surface-variant disabled:opacity-50"
            >
              {testRzp.isPending ? "Testing…" : "Test Razorpay"}
            </button>
          </div>
        )}

        {tab === "shipping" && (
          <div className="space-y-4">
            <Toggle
              label="Shiprocket enabled"
              on={draft.shipping?.shiprocketEnabled ?? false}
              onChange={(v) => merge("shipping", { shiprocketEnabled: v })}
            />
            <Field
              label="Shiprocket Token"
              type="password"
              value={draft.shipping?.shiprocketToken ?? ""}
              onChange={(v) => merge("shipping", { shiprocketToken: v })}
            />
            <NumField
              label="Free Shipping Threshold (₹)"
              value={draft.shipping?.freeShippingThreshold}
              onChange={(v) => merge("shipping", { freeShippingThreshold: v })}
              hint="Orders at or above this value ship free."
            />
            <button
              onClick={() => handleTest(() => testShip.mutateAsync())}
              disabled={testShip.isPending}
              className="border border-divider text-text-secondary text-sm rounded-button h-10 px-4 hover:bg-surface-variant disabled:opacity-50"
            >
              {testShip.isPending ? "Testing…" : "Test Shiprocket"}
            </button>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-4">
            <Field
              label="FCM Server Key"
              type="password"
              value={draft.notifications?.fcmServerKey ?? ""}
              onChange={(v) => merge("notifications", { fcmServerKey: v })}
              hint="Used to send push notifications to the mobile app"
            />
            <Toggle
              label="Order confirmation email"
              on={draft.notifications?.orderConfirmationEmail ?? true}
              onChange={(v) => merge("notifications", { orderConfirmationEmail: v })}
            />
            <Toggle
              label="Low stock alert email"
              on={draft.notifications?.lowStockAlertEmail ?? true}
              onChange={(v) => merge("notifications", { lowStockAlertEmail: v })}
            />
            <div className="pt-3 border-t border-divider">
              <p className="text-sm font-medium text-text-primary">Email delivery (SMTP)</p>
              <p className="text-[11.5px] text-text-tertiary mt-0.5 mb-3">
                Sign-in codes are delivered by email, so customers cannot log in at all if SMTP
                is broken. Credentials live in the server environment, not here.
              </p>
              <button
                onClick={() => handleTest(() => testSmtp.mutateAsync())}
                disabled={testSmtp.isPending}
                className="border border-divider text-text-secondary text-sm rounded-button h-10 px-4 hover:bg-surface-variant disabled:opacity-50"
              >
                {testSmtp.isPending ? "Testing…" : "Test email connection"}
              </button>
            </div>
          </div>
        )}

        {tab === "tax" && (
          <div className="space-y-4">
            <Toggle
              label="GST enabled"
              on={draft.tax?.gstEnabled ?? false}
              onChange={(v) => merge("tax", { gstEnabled: v })}
            />
            <Field
              label="GST Number"
              value={draft.tax?.gstNumber ?? ""}
              onChange={(v) => merge("tax", { gstNumber: v })}
            />
            <NumField
              label="Default GST Rate (%)"
              value={draft.tax?.defaultGstRate}
              onChange={(v) => merge("tax", { defaultGstRate: v })}
              hint="Applied to products that don't carry their own rate."
            />
          </div>
        )}

        {tab === "advanced" && (
          <div className="space-y-4">
            <Toggle
              label="Maintenance Mode"
              description="Customer app shows a maintenance screen and blocks orders"
              on={draft.general?.maintenanceMode ?? false}
              onChange={(v) => merge("general", { maintenanceMode: v })}
            />
            <Toggle
              label="Audit log enabled"
              description="Records every admin action. Leave on unless storage is a concern."
              on={draft.advanced?.auditLogEnabled ?? true}
              onChange={(v) => merge("advanced", { auditLogEnabled: v })}
            />
            <NumField
              label="API rate limit (requests/min)"
              value={draft.advanced?.apiRateLimit as number | undefined}
              onChange={(v) => merge("advanced", { apiRateLimit: v })}
            />
          </div>
        )}

        <div className="flex justify-end pt-4 mt-4 border-t border-divider">
          <button
            onClick={handleSave}
            disabled={update.isPending}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {update.isPending ? "Saving…" : `Save ${TABS.find((t) => t.v === tab)?.label}`}
          </button>
        </div>
      </div>
    </div>
  );
}
