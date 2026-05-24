"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, Smartphone, ShieldCheck } from "lucide-react";

const VALID_EMAIL = "admin@huseni.com";
const VALID_PASSWORD = "Huseni@123";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [otpToast, setOtpToast] = useState(false);
  const [forgotModal, setForgotModal] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
    if (email === VALID_EMAIL && password === VALID_PASSWORD) {
      router.push("/dashboard");
    } else {
      setError("Invalid email or password. Please try again.");
    }
  };

  const handleOtp = () => {
    setOtpToast(true);
    setTimeout(() => setOtpToast(false), 3000);
  };

  return (
    <>
      {/* OTP Toast */}
      {otpToast && (
        <div
          className="fixed top-6 right-6 z-50 px-5 py-3 rounded-xl text-white text-sm font-medium shadow-lg"
          style={{ backgroundColor: "#1C2951" }}
        >
          📱 OTP login coming soon
        </div>
      )}

      {/* Forgot Password Modal */}
      {forgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-2xl p-8 shadow-2xl w-full max-w-sm text-center">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: "#FFF3D6" }}
            >
              <ShieldCheck className="w-6 h-6" style={{ color: "#E8A020" }} />
            </div>
            <h3 className="font-bold text-lg mb-2" style={{ color: "#1A1A2E" }}>Forgot Password?</h3>
            <p className="text-sm mb-6" style={{ color: "#4F5369" }}>Contact your system administrator to reset your password.</p>
            <button
              onClick={() => setForgotModal(false)}
              className="w-full py-3 rounded-xl font-semibold text-sm"
              style={{ backgroundColor: "#E8A020", color: "#1C2951" }}
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", width: "100vw", height: "100vh", overflow: "hidden", fontFamily: "var(--font-poppins), sans-serif" }}>

        {/* ── LEFT PANEL ── */}
        <div style={{
          width: "50%",
          height: "100%",
          background: "linear-gradient(135deg, #1C2951 0%, #0F1734 100%)",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: 48,
          color: "#fff",
        }}>
          {/* Decorative dot pattern */}
          <svg style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: 0.4, pointerEvents: "none" }}>
            <defs>
              <pattern id="dots" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="rgba(232,160,32,0.25)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>

          {/* Gold radial glow top-right */}
          <div style={{
            position: "absolute",
            top: -100,
            right: -100,
            width: 400,
            height: 400,
            background: "radial-gradient(circle, rgba(232,160,32,0.25), transparent 70%)",
            borderRadius: "50%",
            pointerEvents: "none",
          }} />

          {/* Center content */}
          <div style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}>
            {/* Logo row */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
              <div style={{
                width: 72,
                height: 72,
                borderRadius: 18,
                backgroundColor: "#E8A020",
                color: "#1C2951",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 40,
                fontWeight: 700,
                letterSpacing: -1,
                boxShadow: "0 12px 32px rgba(232,160,32,0.4)",
                flexShrink: 0,
              }}>H</div>
              <div>
                <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: -0.5, lineHeight: 1.1 }}>Huseni Hub</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", letterSpacing: 0.4, marginTop: 2 }}>EST. 1986 · GODHRA</div>
              </div>
            </div>

            {/* Filled gold badge */}
            <div style={{
              display: "inline-flex",
              padding: "6px 14px",
              backgroundColor: "#E8A020",
              color: "#1C2951",
              borderRadius: 100,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 0.5,
              marginTop: 4,
            }}>
              ADMIN PANEL · v1.0.0
            </div>

            {/* Store name */}
            <div style={{ fontSize: 16, color: "rgba(255,255,255,0.9)", marginTop: 18, fontWeight: 500 }}>
              Huseni Stationery &amp; Paper Mart
            </div>

            {/* Address */}
            <div style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.55)",
              textAlign: "center",
              maxWidth: 320,
              lineHeight: 1.5,
            }}>
              Pinjarwad, M.G. Road, Near Jama Masjid<br />
              Godhra — Panchmahal · Gujarat 389001
            </div>

            {/* Feature pills */}
            <div style={{ display: "flex", gap: 10, marginTop: 30 }}>
              {[
                ["📦", "Manage Orders"],
                ["📊", "View Reports"],
                ["🔔", "Notifications"],
              ].map(([emoji, label]) => (
                <div
                  key={label}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 16px",
                    backgroundColor: "rgba(255,255,255,0.06)",
                    backdropFilter: "blur(8px)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 100,
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 12.5,
                    fontWeight: 500,
                  }}
                >
                  <span>{emoji}</span>
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom copyright */}
          <div style={{
            position: "absolute",
            bottom: 32,
            left: 0,
            right: 0,
            textAlign: "center",
            fontSize: 11,
            color: "rgba(255,255,255,0.4)",
          }}>
            © 2026 Huseni Stationery &amp; Paper Mart · Made in Godhra 🧡
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{
          width: "50%",
          height: "100%",
          backgroundColor: "#F5F3EF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 48,
        }}>
          {/* White card */}
          <div style={{
            width: 400,
            backgroundColor: "#FFFFFF",
            borderRadius: 20,
            padding: 36,
            boxShadow: "0 12px 48px rgba(0,0,0,0.10)",
          }}>
            {/* Heading */}
            <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: -0.4, color: "#1A1A2E" }}>
              Welcome Back 👋
            </div>
            <div style={{ fontSize: 13.5, color: "#4F5369", marginTop: 6 }}>
              Sign in to your Huseni Hub admin account
            </div>

            <form onSubmit={handleSignIn} noValidate>
              <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 14 }}>

                {/* Email field */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "#4F5369", marginBottom: 6 }}>
                    Email Address
                  </div>
                  <div style={{ position: "relative" }}>
                    <Mail
                      style={{
                        position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                        width: 16, height: 16, color: "#9298A8", pointerEvents: "none",
                      }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="murtuza@huseni.in"
                      style={{
                        width: "100%",
                        height: 44,
                        padding: "0 14px 0 40px",
                        border: "1.5px solid #E8E9ED",
                        borderRadius: 10,
                        fontSize: 14,
                        color: "#1A1A2E",
                        outline: "none",
                        backgroundColor: "#fff",
                        fontFamily: "var(--font-poppins), sans-serif",
                        boxSizing: "border-box",
                        transition: "border-color 0.2s, box-shadow 0.2s",
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "#E8A020";
                        e.target.style.boxShadow = "0 0 0 3px rgba(232,160,32,0.15)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "#E8E9ED";
                        e.target.style.boxShadow = "none";
                      }}
                    />
                  </div>
                </div>

                {/* Password field */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: "#4F5369" }}>Password</span>
                    <button
                      type="button"
                      onClick={() => setForgotModal(true)}
                      style={{
                        fontSize: 11.5,
                        color: "#E8A020",
                        fontWeight: 500,
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontFamily: "var(--font-poppins), sans-serif",
                        padding: 0,
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div style={{ position: "relative" }}>
                    <Lock
                      style={{
                        position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
                        width: 16, height: 16, color: "#9298A8", pointerEvents: "none",
                      }}
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      style={{
                        width: "100%",
                        height: 44,
                        padding: "0 40px 0 40px",
                        border: "1.5px solid #E8E9ED",
                        borderRadius: 10,
                        fontSize: 14,
                        color: "#1A1A2E",
                        outline: "none",
                        backgroundColor: "#fff",
                        fontFamily: "var(--font-poppins), sans-serif",
                        boxSizing: "border-box",
                        transition: "border-color 0.2s, box-shadow 0.2s",
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "#E8A020";
                        e.target.style.boxShadow = "0 0 0 3px rgba(232,160,32,0.15)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "#E8E9ED";
                        e.target.style.boxShadow = "none";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                        background: "transparent", border: "none", cursor: "pointer",
                        color: "#9298A8", padding: 0, display: "flex",
                      }}
                    >
                      {showPassword
                        ? <EyeOff style={{ width: 16, height: 16 }} />
                        : <Eye style={{ width: 16, height: 16 }} />
                      }
                    </button>
                  </div>
                </div>

                {/* Remember me */}
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#4F5369", cursor: "pointer", marginTop: 4 }}>
                  <div
                    onClick={() => setRememberMe(!rememberMe)}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: rememberMe ? "none" : "1.5px solid #D0D0D0",
                      backgroundColor: rememberMe ? "#E8A020" : "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    {rememberMe && (
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  Remember me on this device
                </label>

                {/* Error message */}
                {error && (
                  <div style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    backgroundColor: "#FDECEE",
                    color: "#E63946",
                    border: "1px solid rgba(230,57,70,0.2)",
                    fontSize: 13,
                    fontWeight: 500,
                  }}>
                    ⚠️ {error}
                  </div>
                )}

                {/* Sign In button */}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: "100%",
                    height: 52,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: loading ? "#C47E10" : "#E8A020",
                    color: "#1C2951",
                    border: "none",
                    borderRadius: 12,
                    fontSize: 15,
                    fontWeight: 600,
                    cursor: loading ? "not-allowed" : "pointer",
                    fontFamily: "var(--font-poppins), sans-serif",
                    marginTop: 4,
                    transition: "background-color 0.2s",
                  }}
                  onMouseEnter={(e) => { if (!loading) e.currentTarget.style.backgroundColor = "#C47E10"; }}
                  onMouseLeave={(e) => { if (!loading) e.currentTarget.style.backgroundColor = "#E8A020"; }}
                >
                  {loading ? (
                    <>
                      <svg className="spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="rgba(28,41,81,0.3)" strokeWidth="3" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="#1C2951" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    "Sign In to Admin Panel"
                  )}
                </button>

                {/* OR divider */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0" }}>
                  <div style={{ flex: 1, height: 1, backgroundColor: "#E8E9ED" }} />
                  <span style={{ fontSize: 11, color: "#9298A8", fontWeight: 500, letterSpacing: 1 }}>OR</span>
                  <div style={{ flex: 1, height: 1, backgroundColor: "#E8E9ED" }} />
                </div>

                {/* OTP button */}
                <button
                  type="button"
                  onClick={handleOtp}
                  style={{
                    width: "100%",
                    height: 52,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: "transparent",
                    color: "#1C2951",
                    border: "1.5px solid #1C2951",
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: "pointer",
                    fontFamily: "var(--font-poppins), sans-serif",
                    transition: "background-color 0.2s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(28,41,81,0.05)")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                >
                  <Smartphone style={{ width: 18, height: 18 }} />
                  Login with OTP
                </button>
              </div>
            </form>

            {/* Footer */}
            <div style={{
              textAlign: "center",
              fontSize: 11,
              color: "#9298A8",
              marginTop: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}>
              <ShieldCheck style={{ width: 11, height: 11 }} />
              Secured by 256-bit SSL · Huseni Hub Admin v1.0.0
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin { animation: spin 0.8s linear infinite; }
      `}</style>
    </>
  );
}
