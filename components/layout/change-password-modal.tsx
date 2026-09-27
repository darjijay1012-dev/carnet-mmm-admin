"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import {
  MIN_PASSWORD_LENGTH,
  PasswordStrengthMeter,
} from "@/components/shared/password-strength";
import { useChangeAdminPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

type Field = "currentPassword" | "newPassword" | "confirm";

function PasswordInput({
  label,
  value,
  onChange,
  error,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          className={`w-full h-11 px-3.5 pr-10 border-[1.5px] rounded-input text-sm text-text-primary bg-surface focus:outline-none focus:border-accent ${
            error ? "border-error" : "border-divider"
          }`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-error text-xs mt-1">{error}</p>}
    </div>
  );
}

export function ChangePasswordModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const change = useChangeAdminPassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const reset = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setErrors({});
  };

  const close = () => {
    if (change.isPending) return;
    reset();
    onClose();
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const errs: Partial<Record<Field, string>> = {};
    if (!current) errs.currentPassword = "Enter your current password.";
    if (next.length < MIN_PASSWORD_LENGTH)
      errs.newPassword = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    else if (next === current) errs.newPassword = "Choose a password you haven't used here.";
    if (confirm !== next) errs.confirm = "Passwords don't match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await change.mutateAsync({ currentPassword: current, newPassword: next });
      toast.success("Password changed. Other sessions were signed out.");
      reset();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "INVALID_PASSWORD" || err.field === "currentPassword") {
          setErrors({ currentPassword: err.message || "Current password is incorrect." });
          return;
        }
        if (err.code === "SAME_PASSWORD") {
          setErrors({ newPassword: err.message || "New password must differ from the current one." });
          return;
        }
        if (err.field === "newPassword") {
          setErrors({ newPassword: err.message });
          return;
        }
        toast.error(err.message);
        return;
      }
      toast.error("Couldn't change password. Please try again.");
    }
  };

  return (
    <ModalWrapper
      open={open}
      onClose={close}
      title="Change password"
      width="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={close}
            disabled={change.isPending}
            className="px-4 h-10 rounded-button border border-divider text-sm font-medium text-text-secondary hover:bg-surface-variant transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => submit()}
            disabled={change.isPending}
            className="px-5 h-10 rounded-button bg-accent hover:bg-accent-dark text-primary text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {change.isPending ? "Saving…" : "Update password"}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <PasswordInput
          label="Current password"
          value={current}
          onChange={setCurrent}
          error={errors.currentPassword}
          autoComplete="current-password"
        />
        <div>
          <PasswordInput
            label="New password"
            value={next}
            onChange={setNext}
            error={errors.newPassword}
            autoComplete="new-password"
          />
          <PasswordStrengthMeter password={next} />
        </div>
        <PasswordInput
          label="Confirm new password"
          value={confirm}
          onChange={setConfirm}
          error={errors.confirm}
          autoComplete="new-password"
        />
        <p className="text-xs text-text-tertiary">
          You&apos;ll stay signed in here; every other device will be signed out.
        </p>
        {/* Lets Enter submit from any field. */}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </ModalWrapper>
  );
}
