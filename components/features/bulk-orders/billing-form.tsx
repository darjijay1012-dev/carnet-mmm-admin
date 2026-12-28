"use client";

import { BulkBilling, BulkRequestPatch, GSTIN_RE } from "@/lib/api/bulk-orders";

import { inputCls, labelCls } from "./bulk-ui";

export interface BillingDraft {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  gstin: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export const emptyBilling = (): BillingDraft => ({
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  gstin: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
});

export function billingFromApi(b: BulkBilling | null | undefined, fallback: Partial<BillingDraft> = {}): BillingDraft {
  return {
    businessName: b?.businessName ?? fallback.businessName ?? "",
    contactName: b?.contactName ?? fallback.contactName ?? "",
    email: b?.email ?? fallback.email ?? "",
    phone: b?.phone ?? fallback.phone ?? "",
    gstin: b?.gstin ?? fallback.gstin ?? "",
    line1: b?.address?.line1 ?? "",
    line2: b?.address?.line2 ?? "",
    city: b?.address?.city ?? "",
    state: b?.address?.state ?? "",
    pincode: b?.address?.pincode ?? "",
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type BillingErrors = Partial<Record<keyof BillingDraft, string>>;

export function validateBilling(d: BillingDraft): BillingErrors {
  const e: BillingErrors = {};
  if (d.businessName.trim().length < 2) e.businessName = "Business name is required";
  if (!EMAIL_RE.test(d.email.trim())) e.email = "Enter a valid email";
  const phone = d.phone.replace(/[\s-]/g, "");
  if (phone && !/^(\+?91)?[6-9]\d{9}$/.test(phone)) e.phone = "Enter a valid 10-digit mobile number";
  const gstin = d.gstin.trim().toUpperCase();
  if (gstin && !GSTIN_RE.test(gstin)) e.gstin = "Invalid GSTIN (15 characters, e.g. 24ABCDE1234F1Z5)";
  if (d.pincode.trim() && !/^\d{6}$/.test(d.pincode.trim())) e.pincode = "6 digits";
  return e;
}

export function billingToPatch(d: BillingDraft): NonNullable<BulkRequestPatch["billing"]> {
  return {
    businessName: d.businessName.trim(),
    contactName: d.contactName.trim(),
    email: d.email.trim().toLowerCase(),
    phone: d.phone.trim(),
    gstin: d.gstin.trim().toUpperCase(),
    address: {
      line1: d.line1.trim(),
      line2: d.line2.trim(),
      city: d.city.trim(),
      state: d.state.trim(),
      pincode: d.pincode.trim(),
    },
  };
}

export function BillingForm({
  value,
  onChange,
  errors,
  idPrefix = "bf",
}: {
  value: BillingDraft;
  onChange: (next: BillingDraft) => void;
  /** Shown only for fields present here. */
  errors: BillingErrors;
  idPrefix?: string;
}) {
  const set = (k: keyof BillingDraft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [k]: k === "gstin" ? e.target.value.toUpperCase().replace(/\s/g, "") : e.target.value });

  const field = (k: keyof BillingDraft, label: string, opts: { placeholder?: string; type?: string; span?: boolean; max?: number } = {}) => (
    <div className={opts.span ? "sm:col-span-2" : undefined}>
      <label className={labelCls} htmlFor={`${idPrefix}-${k}`}>{label}</label>
      <input
        id={`${idPrefix}-${k}`}
        type={opts.type ?? "text"}
        value={value[k]}
        onChange={set(k)}
        placeholder={opts.placeholder}
        maxLength={opts.max ?? 200}
        className={`${inputCls} ${errors[k] ? "border-error focus:border-error" : ""} ${k === "gstin" ? "font-mono uppercase" : ""}`}
      />
      {errors[k] && <p className="text-error text-xs mt-1">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {field("businessName", "Business name *", { span: true })}
      {field("contactName", "Contact person")}
      {field("phone", "Phone", { placeholder: "98765 43210", max: 20 })}
      {field("email", "Email *", { type: "email" })}
      {field("gstin", "GSTIN", { placeholder: "24ABCDE1234F1Z5", max: 15 })}
      {field("line1", "Address line 1", { span: true })}
      {field("line2", "Address line 2", { span: true })}
      {field("city", "City")}
      {field("state", "State", { placeholder: "e.g. Gujarat" })}
      {field("pincode", "Pincode", { max: 6 })}
    </div>
  );
}
