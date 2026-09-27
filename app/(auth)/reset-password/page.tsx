"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, TimerOff } from "lucide-react";
import toast from "react-hot-toast";

import { AuthShell } from "@/components/layout/auth-shell";
import {
  MIN_PASSWORD_LENGTH,
  PasswordStrengthMeter,
} from "@/components/shared/password-strength";
import { useResetAdminPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { clearAdminSession } from "@/lib/api/cookies";

const primaryButtonClass =
  "w-full h-[52px] flex items-center justify-center gap-2 bg-accent hover:bg-accent-dark disabled:bg-accent-dark disabled:cursor-not-allowed text-primary border-0 rounded-button text-[15px] font-semibold mt-1 transition-colors";

function PasswordField({
  label,
  value,
  onChange,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="text-xs font-medium text-text-secondary mb-1.5">{label}</div>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="new-password"
          autoFocus={autoFocus}
          placeholder="••••••••••"
          className="w-full h-11 pl-10 pr-10 border-[1.5px] border-divider rounded-input text-sm text-text-primary bg-surface focus:outline-none focus:border-accent"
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
    </div>
  );
}

function LinkProblem({ invite, title, body }: { invite: boolean; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-full bg-error-surface flex items-center justify-center mb-4">
        <TimerOff className="w-6 h-6 text-error" />
      </div>
      <div className="text-xl font-semibold tracking-tight text-text-primary">{title}</div>
      <p className="text-[13.5px] text-text-secondary mt-2 leading-relaxed">{body}</p>
      <Link href="/login" className={`${primaryButtonClass} mt-6`}>
        {invite ? "Go to sign in" : "Request a new link"}
      </Link>
      <p className="text-xs text-text-tertiary mt-3">
        {invite
          ? "Use “Forgot password?” on the sign-in page, or ask a Super Admin to resend your invite."
          : "Use “Forgot password?” on the sign-in page to get a fresh link."}
      </p>
    </div>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const invite = params.get("invite") === "1";
  const reset = useResetAdminPassword();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  if (!token) {
    return (
      <LinkProblem
        invite={invite}
        title="This link is incomplete"
        body="The reset link is missing its token. Open the link from your email again, or request a new one."
      />
    );
  }

  if (expired) {
    return (
      <LinkProblem
        invite={invite}
        title={invite ? "This invite has expired" : "This link has expired"}
        body={
          invite
            ? "Invite links are valid for 72 hours and can only be used once."
            : "Reset links are valid for 30 minutes and can only be used once."
        }
      />
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    try {
      const res = await reset.mutateAsync({ token, newPassword: password });
      // All sessions for this admin are revoked server-side; drop any stale
      // cookies in this browser too so login starts clean.
      clearAdminSession();
      toast.success(
        invite ? "Password set — sign in to get started" : "Password updated — sign in with your new password",
      );
      router.replace(`/login?email=${encodeURIComponent(res.email)}`);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 410 || err.code === "EXPIRED")) {
        setExpired(true);
        return;
      }
      setError(err instanceof ApiError ? err.message : "Couldn't update your password. Please try again.");
    }
  };

  return (
    <>
      <div className="text-2xl font-semibold tracking-tight text-text-primary">
        {invite ? "Welcome — set your password" : "Choose a new password"}
      </div>
      <div className="text-[13.5px] text-text-secondary mt-1.5">
        {invite
          ? "You've been invited to the Carnet admin panel. Pick a password to activate your account."
          : "Enter a new password for your Carnet admin account."}
      </div>

      <form onSubmit={submit} noValidate>
        <div className="mt-7 flex flex-col gap-3.5">
          <div>
            <PasswordField label="New password" value={password} onChange={setPassword} autoFocus />
            <PasswordStrengthMeter password={password} />
          </div>
          <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} />

          {error && (
            <div className="px-3.5 py-3 rounded-input bg-error-surface text-error border border-error/20 text-[13px] font-medium">
              {error}
            </div>
          )}

          <button type="submit" disabled={reset.isPending} className={primaryButtonClass}>
            {reset.isPending ? "Saving…" : invite ? "Set password" : "Update password"}
          </button>

          <Link href="/login" className="text-center text-[12.5px] text-text-secondary hover:text-text-primary">
            Back to sign in
          </Link>
        </div>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
