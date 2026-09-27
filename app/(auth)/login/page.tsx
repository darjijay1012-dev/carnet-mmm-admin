"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Mail, Lock, MailCheck } from "lucide-react";
import toast from "react-hot-toast";

import { AuthShell } from "@/components/layout/auth-shell";
import { useLoginAdmin, useRequestAdminPasswordReset } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { firstAccessiblePath } from "@/lib/hooks/use-can";

const inputClass =
  "w-full h-11 px-3.5 pl-10 border-[1.5px] border-divider rounded-input text-sm text-text-primary bg-surface focus:outline-none focus:border-accent";

const primaryButtonClass =
  "w-full h-[52px] flex items-center justify-center gap-2 bg-accent hover:bg-accent-dark disabled:bg-accent-dark disabled:cursor-not-allowed text-primary border-0 rounded-button text-[15px] font-semibold mt-1 transition-colors";

const FORGOT_CONFIRMATION = "If that email belongs to an admin, a reset link is on its way.";

function ForgotPasswordPanel({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: (email: string) => void;
}) {
  const forgot = useRequestAdminPasswordReset();
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError("Enter the email address you sign in with.");
      return;
    }
    try {
      await forgot.mutateAsync({ email: trimmed });
      setSent(true);
    } catch (err) {
      // Validation / rate-limit / network errors are real; unknown emails
      // never reach here (the backend always answers resetTokenSent: true).
      if (!(err instanceof ApiError)) {
        setError("Couldn't send the reset link. Please try again.");
      } else if (err.status >= 500) {
        setError("Something went wrong. Please try again in a moment.");
      } else {
        // 400 (bad email), 429 (rate limit), NETWORK — all say nothing about
        // whether the address exists.
        setError(err.message);
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => onBack(email)}
        className="flex items-center gap-1.5 text-[12.5px] text-text-secondary hover:text-text-primary mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
      </button>
      <div className="text-2xl font-semibold tracking-tight text-text-primary">Reset your password</div>
      <div className="text-[13.5px] text-text-secondary mt-1.5">
        We&apos;ll email you a link to choose a new password. It&apos;s valid for 30 minutes.
      </div>

      {sent ? (
        <div className="mt-7 flex flex-col items-center text-center gap-3 px-4 py-6 rounded-card bg-success-surface">
          <MailCheck className="w-8 h-8 text-success" />
          <p className="text-[13.5px] text-text-primary font-medium leading-relaxed">
            {FORGOT_CONFIRMATION}
          </p>
          <p className="text-xs text-text-tertiary">Check your inbox (and spam folder).</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <div className="mt-7 flex flex-col gap-3.5">
            <div>
              <div className="text-xs font-medium text-text-secondary mb-1.5">Email Address</div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="murtuza@carnet.in"
                  autoFocus
                  autoComplete="email"
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <div className="px-3.5 py-3 rounded-input bg-error-surface text-error border border-error/20 text-[13px] font-medium">
                {error}
              </div>
            )}

            <button type="submit" disabled={forgot.isPending} className={primaryButtonClass}>
              {forgot.isPending ? "Sending…" : "Send reset link"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const login = useLoginAdmin();
  const [email, setEmail] = useState(() => params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"login" | "forgot">("login");

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    try {
      const user = await login.mutateAsync({ email: email.trim(), password });
      toast.success("Welcome back");
      // Land on the first page this admin can actually open (dashboard for
      // most roles; e.g. Orders for a Delivery Agent).
      router.replace(firstAccessiblePath(user) ?? "/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Sign in failed. Please try again.";
      setError(message);
    }
  };

  if (mode === "forgot") {
    return (
      <ForgotPasswordPanel
        initialEmail={email}
        onBack={(typed) => {
          if (typed) setEmail(typed);
          setMode("login");
        }}
      />
    );
  }

  return (
    <>
      <div className="text-2xl font-semibold tracking-tight text-text-primary">Welcome Back</div>
      <div className="text-[13.5px] text-text-secondary mt-1.5">
        Sign in to your Carnet admin account
      </div>

      <form onSubmit={handleSignIn} noValidate>
        <div className="mt-7 flex flex-col gap-3.5">
          <div>
            <div className="text-xs font-medium text-text-secondary mb-1.5">
              Email Address
            </div>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="murtuza@carnet.in"
                autoComplete="email"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-medium text-text-secondary">Password</span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("forgot");
                }}
                className="text-[11.5px] text-accent font-medium hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                autoComplete="current-password"
                autoFocus={!!params.get("email")}
                className="w-full h-11 pl-10 pr-10 border-[1.5px] border-divider rounded-input text-sm text-text-primary bg-surface focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12.5px] text-text-secondary cursor-pointer mt-1">
            <div
              onClick={() => setRememberMe(!rememberMe)}
              className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 cursor-pointer ${
                rememberMe ? "bg-accent border-0" : "bg-surface border-[1.5px] border-[#D0D0D0]"
              }`}
            >
              {rememberMe && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            Remember me on this device
          </label>

          {error && (
            <div className="px-3.5 py-3 rounded-input bg-error-surface text-error border border-error/20 text-[13px] font-medium">
              {error}
            </div>
          )}

          <button type="submit" disabled={login.isPending} className={primaryButtonClass}>
            {login.isPending ? "Signing in…" : "Sign In to Admin Panel"}
          </button>
        </div>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
