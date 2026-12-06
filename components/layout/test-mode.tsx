"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, FlaskConical, KeyRound, Plus, RefreshCw, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import { ApiError } from "@/lib/api/client";
import {
  TEST_CODE_RX,
  TestAccount,
  TestGateway,
  TestModeStatus,
  useAddTestAccount,
  useDeleteTestAccount,
  useResetTestProducts,
  useTestMode,
  useTestRazorpayTestKeys,
  useUpdateTestAccount,
  useUpdateTestMode,
} from "@/lib/api/test-mode";
import { useCan } from "@/lib/hooks/use-can";

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong");
const inr = (n: number) => `₹${Number(n ?? 0).toLocaleString("en-IN")}`;
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fmtWhen = (d: string | null) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "never";

/** Everyone who sees the test products: tester emails plus enabled test accounts. */
const testerCount = (d: TestModeStatus) =>
  new Set([
    ...d.testers.map((t) => t.email),
    ...(d.testAccounts ?? []).filter((a) => a.enabled).map((a) => a.email),
  ]).size;

const gatewayLabel = (g: TestGateway) => (g === "test" ? "Razorpay Test — no real money" : "Razorpay Live — real money");

/** Top-bar pill: shows whether Test Mode is on and opens its panel. */
export function TestModeButton() {
  const { can } = useCan();
  const { data } = useTestMode();
  const [open, setOpen] = useState(false);
  if (!can("settings:read")) return null;
  const on = !!data?.enabled;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Test Mode — order ₹10 / ₹20 test products from the app without affecting anything else"
        className={`flex items-center gap-1.5 h-10 px-3 rounded-input text-xs font-semibold transition-colors ${
          on
            ? "bg-warning text-white hover:opacity-90"
            : "bg-[#EEEDF0] text-text-secondary hover:text-text-primary"
        }`}
      >
        <FlaskConical className="w-4 h-4" />
        Test Mode{on ? ": ON" : ""}
      </button>
      <TestModeModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Banner under the top bar on every page while Test Mode is on. */
export function TestModeBanner() {
  const { can } = useCan();
  const { data } = useTestMode();
  const [open, setOpen] = useState(false);
  if (!can("settings:read") || !data?.enabled) return null;
  return (
    <>
      <div className="flex items-center gap-3 px-6 py-2 bg-warning-surface border-b border-warning/40 flex-shrink-0">
        <FlaskConical className="w-4 h-4 text-warning flex-shrink-0" />
        <p className="flex-1 text-[13px] text-text-primary">
          <span className="font-semibold">Test Mode is ON</span> · {testerCount(data)} tester
          {testerCount(data) === 1 ? "" : "s"} · {gatewayLabel(data.gateway)} · test orders are free-delivery,
          never shipped and left out of revenue.
        </p>
        <button
          onClick={() => setOpen(true)}
          className="px-3 h-8 rounded-button bg-accent hover:bg-accent-dark text-primary text-xs font-semibold transition-colors"
        >
          Manage
        </button>
      </div>
      <TestModeModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function Section({ title, children, hint }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="py-4 border-b border-divider last:border-b-0">
      <p className="text-text-primary font-semibold text-sm">{title}</p>
      {hint && <p className="text-text-tertiary text-xs mt-0.5 mb-3">{hint}</p>}
      {!hint && <div className="mb-3" />}
      {children}
    </section>
  );
}

function TestModeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { can } = useCan();
  const canWrite = can("settings:write");
  const query = useTestMode();
  const update = useUpdateTestMode();
  const reset = useResetTestProducts();
  const checkKeys = useTestRazorpayTestKeys();
  const [email, setEmail] = useState("");

  const data: TestModeStatus | undefined = query.data;
  const busy = update.isPending || reset.isPending;

  const save = async (body: Parameters<typeof update.mutateAsync>[0], ok: string) => {
    try {
      await update.mutateAsync(body);
      toast.success(ok);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const addTester = () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RX.test(e)) return toast.error("Enter a valid email");
    if (!data) return;
    if (data.testers.some((t) => t.email === e)) return toast.error("Already a tester");
    setEmail("");
    save({ testerEmails: [...data.testers.map((t) => t.email), e] }, `${e} added as a tester`);
  };

  const removeTester = (e: string) =>
    data && save({ testerEmails: data.testers.filter((t) => t.email !== e).map((t) => t.email) }, `${e} removed`);

  return (
    <ModalWrapper open={open} onClose={onClose} title="Test Mode" width="max-w-2xl">
      {query.isLoading || !data ? (
        <p className="text-text-tertiary text-sm py-8 text-center">Loading…</p>
      ) : (
        <div className="-my-4">
          <Section
            title="Test Mode"
            hint="When on, the testers below see two hidden test products (₹10 and ₹20) at the start of the app's home row and can order them end to end. Nobody else sees them."
          >
            <div className="flex items-center gap-3">
              <Switch
                checked={data.enabled}
                disabled={!canWrite || busy}
                label="Test Mode"
                onChange={(next) => {
                  if (next && testerCount(data) === 0) {
                    toast.error("Add at least one tester email or test account first");
                    return;
                  }
                  save({ enabled: next }, next ? "Test Mode is on" : "Test Mode is off");
                }}
              />
              <span className="text-sm text-text-secondary">{data.enabled ? "On" : "Off"}</span>
            </div>
          </Section>

          <Section
            title="Testers"
            hint="Customer accounts (the email they sign in to the app with). Sign out and back in on the phone if the products don't show."
          >
            <div className="flex flex-wrap gap-2 mb-3">
              {data.testers.length === 0 && <p className="text-text-tertiary text-xs">No testers yet.</p>}
              {data.testers.map((t) => (
                <span
                  key={t.email}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 h-8 rounded-pill bg-surface-variant text-xs text-text-primary"
                >
                  {t.email}
                  {!t.hasAccount && <span className="text-warning font-medium">· no account yet</span>}
                  {canWrite && (
                    <button
                      onClick={() => removeTester(t.email)}
                      disabled={busy}
                      aria-label={`Remove ${t.email}`}
                      className="p-1 rounded-full hover:bg-divider text-text-tertiary hover:text-text-primary"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {canWrite && (
              <div className="flex gap-2">
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTester()}
                  placeholder="tester@email.com"
                  className="flex-1 h-10 px-3.5 border-[1.5px] border-divider rounded-input text-sm bg-surface focus:outline-none focus:border-accent"
                />
                <button
                  onClick={addTester}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-4 h-10 rounded-button bg-primary text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
            )}
          </Section>

          <TestAccountsSection data={data} canWrite={canWrite} />

          <Section title="Payment for test orders" hint="Only test orders use this. Real orders always use the live keys.">
            <div className="space-y-2">
              {(["test", "live"] as const).map((g) => {
                const gw = data.gateways[g];
                const disabled = !canWrite || busy || !gw.configured;
                return (
                  <label
                    key={g}
                    className={`flex items-start gap-3 p-3 rounded-input border-[1.5px] cursor-pointer ${
                      data.gateway === g ? "border-accent bg-accent/5" : "border-divider"
                    } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    <input
                      type="radio"
                      name="test-gateway"
                      className="mt-1"
                      checked={data.gateway === g}
                      disabled={disabled}
                      onChange={() => save({ gateway: g }, `Test orders now use ${gatewayLabel(g)}`)}
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">{gatewayLabel(g)}</p>
                      <p className="text-xs text-text-tertiary mt-0.5">
                        {g === "test"
                          ? "Razorpay's test checkout: pay with a test card / success@razorpay UPI. Refunds are simulated."
                          : "Charges ₹10 / ₹20 for real and refunds it for real. Razorpay keeps its small fee on refunds."}
                      </p>
                      <p className="text-xs mt-1 font-mono text-text-secondary">
                        {gw.configured
                          ? `${gw.keyId} (${gw.mode})`
                          : g === "test"
                            ? "Not set — add RAZORPAY_TEST_KEY_ID / RAZORPAY_TEST_KEY_SECRET to the backend .env"
                            : "Not set — add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET"}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            {data.gateways.test.configured && canWrite && (
              <button
                onClick={async () => {
                  try {
                    const r = await checkKeys.mutateAsync();
                    if (r.ok) toast.success(r.message ?? "Test keys work");
                    else toast.error(r.error ?? "Test keys rejected");
                  } catch (e) {
                    toast.error(errMsg(e));
                  }
                }}
                disabled={checkKeys.isPending}
                className="mt-2 text-xs font-medium text-accent-dark hover:text-accent disabled:opacity-50"
              >
                {checkKeys.isPending ? "Checking…" : "Check test keys with Razorpay"}
              </button>
            )}
          </Section>

          <Section title="Test products" hint="Always hidden from customers. Not listed under Products or Inventory.">
            <div className="space-y-1.5 mb-3">
              {data.products.length === 0 && (
                <p className="text-text-tertiary text-xs">Not created yet — they are created when Test Mode is switched on.</p>
              )}
              {data.products.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-text-primary">{p.name}</span>
                  <span className="text-text-secondary text-xs">
                    {inr(p.price)} · stock {p.stock} · {p.hidden ? "hidden" : "VISIBLE"}
                  </span>
                </div>
              ))}
            </div>
            {canWrite && (
              <button
                onClick={async () => {
                  try {
                    await reset.mutateAsync();
                    toast.success("Test products ready");
                  } catch (e) {
                    toast.error(errMsg(e));
                  }
                }}
                disabled={busy}
                className="flex items-center gap-1.5 text-xs font-medium text-accent-dark hover:text-accent disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Create / top up stock
              </button>
            )}
          </Section>

          <Section title="Recent test orders" hint="Open one to change its status, cancel it, or follow its refund.">
            {data.recentOrders.length === 0 ? (
              <p className="text-text-tertiary text-xs">None yet.</p>
            ) : (
              <div className="space-y-1">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/orders/${o.id}`}
                    onClick={onClose}
                    className="flex items-center justify-between px-2 py-1.5 -mx-2 rounded-lg hover:bg-surface-variant text-sm"
                  >
                    <span className="text-text-primary font-medium">#{o.id}</span>
                    <span className="text-xs text-text-secondary">
                      {inr(o.total)} · {o.status.replace(/_/g, " ")} · {o.paymentMethod === "cod" ? "COD" : "online"}{" "}
                      {o.paymentStatus ?? ""}
                      {o.paymentMethod === "online" && (o.testGateway ? " · test keys" : " · LIVE keys")}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </div>
      )}
    </ModalWrapper>
  );
}

const inputCls =
  "h-10 px-3.5 border-[1.5px] border-divider rounded-input text-sm bg-surface focus:outline-none focus:border-accent";

/** Code input with a show / hide toggle; digits only, max 8. */
function CodeInput({
  value,
  onChange,
  onEnter,
  placeholder = "4–8 digit code",
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        inputMode="numeric"
        autoComplete="new-password"
        autoFocus={autoFocus}
        value={value}
        maxLength={8}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
        onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${inputCls} w-full pr-10 font-mono tracking-widest`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide code" : "Show code"}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-tertiary hover:text-text-primary"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

/**
 * Admin-managed test accounts: sign in to the app with a fixed code instead of
 * an emailed OTP (Play Store review, internal testers). Replaces the old
 * hard-coded reviewer login.
 */
function TestAccountsSection({ data, canWrite }: { data: TestModeStatus; canWrite: boolean }) {
  const add = useAddTestAccount();
  const update = useUpdateTestAccount();
  const remove = useDeleteTestAccount();
  const busy = add.isPending || update.isPending || remove.isPending;
  const accounts = data.testAccounts ?? [];

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const onAdd = async () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RX.test(e)) return setFormError("Enter a valid email");
    if (!TEST_CODE_RX.test(code)) return setFormError("The code must be 4–8 digits");
    if (accounts.some((a) => a.email === e)) return setFormError("This email is already a test account");
    setFormError(null);
    try {
      await add.mutateAsync({ email: e, code, enabled: true });
      setEmail("");
      setCode("");
      toast.success(`${e} can now sign in with the code`);
    } catch (err) {
      setFormError(errMsg(err));
    }
  };

  return (
    <Section
      title="Test accounts"
      hint="These accounts sign in to the app with a fixed code instead of an emailed OTP (Play Store review / internal testers). They also see the test products while Test Mode is on."
    >
      <div className="space-y-2 mb-3">
        {accounts.length === 0 && <p className="text-text-tertiary text-xs">No test accounts yet.</p>}
        {accounts.map((a) => (
          <TestAccountRow
            key={a.email}
            account={a}
            canWrite={canWrite}
            busy={busy}
            onToggle={async (enabled) => {
              try {
                await update.mutateAsync({ email: a.email, enabled });
                toast.success(enabled ? `${a.email} enabled` : `${a.email} disabled`);
              } catch (err) {
                toast.error(errMsg(err));
              }
            }}
            onChangeCode={async (next) => {
              try {
                await update.mutateAsync({ email: a.email, code: next });
                toast.success(`Code changed for ${a.email}`);
                return true;
              } catch (err) {
                toast.error(errMsg(err));
                return false;
              }
            }}
            onDelete={async () => {
              try {
                await remove.mutateAsync(a.email);
                toast.success(`${a.email} removed`);
              } catch (err) {
                toast.error(errMsg(err));
              }
            }}
          />
        ))}
      </div>

      {canWrite && (
        <div className="rounded-input bg-surface-variant p-3">
          <p className="text-xs font-medium text-text-secondary mb-2">Add a test account</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFormError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && onAdd()}
              placeholder="reviewer@email.com"
              aria-label="Test account email"
              type="email"
              autoComplete="off"
              className={`${inputCls} flex-1`}
            />
            <div className="sm:w-44">
              <CodeInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setFormError(null);
                }}
                onEnter={onAdd}
              />
            </div>
            <button
              onClick={onAdd}
              disabled={busy || !email.trim() || !code}
              className="flex items-center justify-center gap-1.5 px-4 h-10 rounded-button bg-primary text-white text-xs font-semibold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> {add.isPending ? "Adding…" : "Add"}
            </button>
          </div>
          {formError && <p className="text-error text-xs mt-1.5">{formError}</p>}
          <p className="text-text-tertiary text-[11px] mt-1.5">
            The code is stored hashed and can&apos;t be shown again, so note it down. The customer account is created on
            the first sign-in.
          </p>
        </div>
      )}
    </Section>
  );
}

function TestAccountRow({
  account: a,
  canWrite,
  busy,
  onToggle,
  onChangeCode,
  onDelete,
}: {
  account: TestAccount;
  canWrite: boolean;
  busy: boolean;
  onToggle: (enabled: boolean) => void;
  onChangeCode: (code: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const [mode, setMode] = useState<"idle" | "code" | "delete">("idle");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const saveCode = async () => {
    if (!TEST_CODE_RX.test(code)) return setErr("The code must be 4–8 digits");
    setErr(null);
    if (await onChangeCode(code)) {
      setCode("");
      setMode("idle");
    }
  };

  return (
    <div className="rounded-input border-[1.5px] border-divider px-3 py-2.5">
      <div className="flex items-center gap-3">
        <Switch
          checked={a.enabled}
          disabled={!canWrite || busy}
          label={`${a.enabled ? "Disable" : "Enable"} ${a.email}`}
          onChange={onToggle}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-medium truncate ${a.enabled ? "text-text-primary" : "text-text-tertiary"}`}>
              {a.email}
            </span>
            <span
              className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-pill ${
                a.hasAccount ? "bg-success-surface text-success" : "bg-warning-surface text-warning"
              }`}
            >
              {a.hasAccount ? "Account created" : "Not signed in yet"}
            </span>
            {!a.enabled && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-pill bg-surface-variant text-text-secondary">
                Disabled
              </span>
            )}
          </div>
          <p className="text-text-tertiary text-[11px] mt-0.5">Last sign-in: {fmtWhen(a.lastUsedAt)}</p>
        </div>
        {canWrite && mode === "idle" && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMode("code")}
              disabled={busy}
              className="flex items-center gap-1 px-2 h-8 rounded-button text-xs font-medium text-accent-dark hover:bg-surface-variant disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5" /> Change code
            </button>
            <button
              onClick={() => setMode("delete")}
              disabled={busy}
              aria-label={`Delete ${a.email}`}
              title="Delete"
              className="p-2 rounded-button text-text-tertiary hover:text-error hover:bg-error-surface disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {mode === "code" && (
        <div className="mt-2.5 sm:pl-[52px]">
          <div className="flex flex-wrap gap-2">
            <div className="w-44">
              <CodeInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setErr(null);
                }}
                onEnter={saveCode}
                placeholder="New 4–8 digit code"
                autoFocus
              />
            </div>
            <button
              onClick={saveCode}
              disabled={busy || !code}
              className="px-3 h-10 rounded-button bg-primary text-white text-xs font-semibold disabled:opacity-50"
            >
              Save code
            </button>
            <button
              onClick={() => {
                setMode("idle");
                setCode("");
                setErr(null);
              }}
              className="px-3 h-10 rounded-button border border-divider text-xs font-medium text-text-secondary hover:bg-surface-variant"
            >
              Cancel
            </button>
          </div>
          {err && <p className="text-error text-xs mt-1.5">{err}</p>}
        </div>
      )}

      {mode === "delete" && (
        <div className="mt-2.5 sm:pl-[52px] flex flex-wrap items-center gap-2">
          <p className="text-xs text-text-primary w-full">
            Remove <strong>{a.email}</strong>? It can no longer sign in with the code. Its customer account and orders
            stay.
          </p>
          <button
            onClick={() => {
              setMode("idle");
              onDelete();
            }}
            disabled={busy}
            className="px-3 h-8 rounded-button bg-error text-white text-xs font-semibold disabled:opacity-50"
          >
            Delete
          </button>
          <button
            onClick={() => setMode("idle")}
            className="px-3 h-8 rounded-button border border-divider text-xs font-medium text-text-secondary hover:bg-surface-variant"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
