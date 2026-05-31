"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import toast from "react-hot-toast";

import {
  AdminSettings,
  useAdminSettings,
  useTestRazorpay,
  useTestShiprocket,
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

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary"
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
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <Field
      label={label}
      value={value != null ? String(value) : ""}
      onChange={(v) => onChange(Number(v) || 0)}
      type="number"
      hint={hint}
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

  const [draft, setDraft] = useState<AdminSettings>({});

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
      await update.mutateAsync({ [tab]: draft[tab] });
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
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Support Email"
                value={draft.general?.supportEmail ?? ""}
                onChange={(v) => merge("general", { supportEmail: v })}
              />
              <Field
                label="Support Phone"
                value={draft.general?.supportPhone ?? ""}
                onChange={(v) => merge("general", { supportPhone: v })}
              />
            </div>
            <Field
              label="Address"
              value={draft.general?.storeAddress ?? ""}
              onChange={(v) => merge("general", { storeAddress: v })}
            />
            <Field
              label="Store Hours"
              value={draft.general?.storeHours ?? ""}
              onChange={(v) => merge("general", { storeHours: v })}
            />
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Razorpay Key ID"
                value={draft.payments?.razorpayKeyId ?? ""}
                onChange={(v) => merge("payments", { razorpayKeyId: v })}
              />
              <Field
                label="Razorpay Webhook Secret"
                type="password"
                value={draft.payments?.razorpayWebhookSecret ?? ""}
                onChange={(v) => merge("payments", { razorpayWebhookSecret: v })}
              />
            </div>
            <Toggle
              label="Online payments enabled"
              on={draft.payments?.onlinePaymentsEnabled ?? true}
              onChange={(v) => merge("payments", { onlinePaymentsEnabled: v })}
            />
            <Toggle
              label="Cash on Delivery enabled"
              on={draft.payments?.codEnabled ?? true}
              onChange={(v) => merge("payments", { codEnabled: v })}
            />
            <NumField
              label="COD Limit (₹)"
              value={draft.payments?.codLimit}
              onChange={(v) => merge("payments", { codLimit: v })}
              hint="Maximum order value allowed for COD"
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
            <Field
              label="Shiprocket Token"
              type="password"
              value={draft.shipping?.shiprocketToken ?? ""}
              onChange={(v) => merge("shipping", { shiprocketToken: v })}
            />
            <div className="grid grid-cols-3 gap-3">
              <NumField
                label="Default Delivery Charge (₹)"
                value={draft.shipping?.defaultDeliveryCharge}
                onChange={(v) => merge("shipping", { defaultDeliveryCharge: v })}
              />
              <NumField
                label="Free Above (₹)"
                value={draft.shipping?.freeDeliveryAbove}
                onChange={(v) => merge("shipping", { freeDeliveryAbove: v })}
              />
              <Field
                label="Pickup Pincode"
                value={draft.shipping?.pickupPincode ?? ""}
                onChange={(v) => merge("shipping", { pickupPincode: v })}
              />
            </div>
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
            <Field
              label="SMS Sender ID"
              value={draft.notifications?.smsSenderId ?? ""}
              onChange={(v) => merge("notifications", { smsSenderId: v })}
            />
            <Field
              label="Email From"
              value={draft.notifications?.emailFrom ?? ""}
              onChange={(v) => merge("notifications", { emailFrom: v })}
            />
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
              label="GST Percent"
              value={draft.tax?.gstPercent}
              onChange={(v) => merge("tax", { gstPercent: v })}
            />
          </div>
        )}

        {tab === "advanced" && (
          <div className="space-y-4">
            <Toggle
              label="Maintenance Mode"
              description="Customer app shows a maintenance screen and blocks orders"
              on={draft.advanced?.maintenanceMode ?? false}
              onChange={(v) => merge("advanced", { maintenanceMode: v })}
            />
            <Field
              label="Maintenance Message"
              value={(draft.advanced?.maintenanceMessage as string) ?? ""}
              onChange={(v) => merge("advanced", { maintenanceMessage: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Min Supported Version"
                value={(draft.advanced?.minSupportedVersion as string) ?? ""}
                onChange={(v) => merge("advanced", { minSupportedVersion: v })}
              />
              <div className="flex items-end">
                <Toggle
                  label="Force update"
                  on={(draft.advanced?.forceUpdate as boolean) ?? false}
                  onChange={(v) => merge("advanced", { forceUpdate: v })}
                />
              </div>
            </div>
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
