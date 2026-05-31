"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import { useLoginAdmin } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();
  const login = useLoginAdmin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [forgotModal, setForgotModal] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    try {
      await login.mutateAsync({ email: email.trim(), password });
      toast.success("Welcome back");
      router.replace("/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Sign in failed. Please try again.";
      setError(message);
    }
  };

  return (
    <>
      {forgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface rounded-modal p-8 shadow-modal w-full max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-accent-light flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-text-primary">Forgot Password?</h3>
            <p className="text-sm text-text-secondary mb-6">
              Contact your system administrator to reset your password.
            </p>
            <button
              onClick={() => setForgotModal(false)}
              className="w-full py-3 rounded-button font-semibold text-sm bg-accent text-primary"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <div className="flex w-screen h-screen overflow-hidden">
        {/* ── LEFT PANEL ── */}
        <div className="w-1/2 h-full relative overflow-hidden flex flex-col justify-center items-center p-12 text-white bg-gradient-to-br from-primary to-[#0F1734]">
          <svg className="absolute inset-0 w-full h-full opacity-40 pointer-events-none">
            <defs>
              <pattern id="dots" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="rgba(232,160,32,0.25)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>

          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(232,160,32,0.25), transparent 70%)" }} />

          <div className="relative flex flex-col items-center gap-3">
            <div className="flex flex-col items-center mb-2">
              {/* Wordmark only (no icon): "Carnet" white SemiBold + "MMM" gold Regular */}
              <span className="font-sans leading-none tracking-tight">
                <span className="font-semibold text-5xl text-white">Carnet</span>
                <span className="font-normal text-2xl text-accent">MMM</span>
              </span>
              <div className="text-[13px] text-white/55 tracking-wider mt-2">EST. 1986 · GODHRA</div>
            </div>

            <div className="inline-flex px-3.5 py-1.5 bg-accent text-primary rounded-pill text-xs font-semibold tracking-wider mt-1">
              ADMIN PANEL · v1.0.0
            </div>

            <div className="text-base text-white/90 mt-4 font-medium">
              Carnet MMM
            </div>

            <div className="text-[13px] text-white/55 text-center max-w-xs leading-relaxed">
              Pinjarwad, M.G. Road, Near Jama Masjid<br />
              Godhra — Panchmahal · Gujarat 389001
            </div>
          </div>

          <div className="absolute bottom-8 left-0 right-0 text-center text-[11px] text-white/40">
            © 2026 Carnet MMM · Made in Godhra
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="w-1/2 h-full bg-background flex items-center justify-center p-12">
          <div className="w-[400px] bg-surface rounded-modal p-9 shadow-card-md">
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
                      className="w-full h-11 px-3.5 pl-10 border-[1.5px] border-divider rounded-input text-sm text-text-primary bg-surface focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-medium text-text-secondary">Password</span>
                    <button
                      type="button"
                      onClick={() => setForgotModal(true)}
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

                <button
                  type="submit"
                  disabled={login.isPending}
                  className="w-full h-[52px] flex items-center justify-center gap-2 bg-accent hover:bg-accent-dark disabled:bg-accent-dark disabled:cursor-not-allowed text-primary border-0 rounded-button text-[15px] font-semibold mt-1 transition-colors"
                >
                  {login.isPending ? "Signing in…" : "Sign In to Admin Panel"}
                </button>
              </div>
            </form>

            <div className="text-center text-[11px] text-text-tertiary mt-7 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3" />
              Secured by 256-bit SSL · Carnet MMM v1.0.0
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
