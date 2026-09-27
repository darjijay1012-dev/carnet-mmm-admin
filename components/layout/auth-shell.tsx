import { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

/** Split-screen brand panel + card used by every (auth) page. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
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
          {children}
          <div className="text-center text-[11px] text-text-tertiary mt-7 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3 h-3" />
            Secured by 256-bit SSL · Carnet MMM v1.0.0
          </div>
        </div>
      </div>
    </div>
  );
}
