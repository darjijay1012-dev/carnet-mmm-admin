"use client";

import { AlertCircle, Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** One numbered step of the form: a plain question, then what answers it. */
export function Step({
  id,
  n,
  title,
  hint,
  error,
  children,
}: {
  id: string;
  n: number;
  title: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`product-${id}`}
      tabIndex={-1}
      className={cn(
        "bg-surface rounded-card shadow-card p-5 sm:p-6 scroll-mt-28 focus:outline-none border-2",
        error ? "border-error/50" : "border-transparent",
      )}
    >
      <div className="flex items-start gap-3 mb-5">
        <span className="w-7 h-7 rounded-full bg-primary text-white text-sm font-semibold flex items-center justify-center flex-shrink-0">
          {n}
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-text-primary font-semibold text-[17px] leading-6">{title}</h2>
          {hint && <p className="text-text-secondary text-[13px] mt-0.5">{hint}</p>}
        </div>
      </div>
      {children}
      {error && (
        <p className="text-error text-sm font-medium mt-4 flex items-center gap-1.5" role="alert">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </p>
      )}
    </section>
  );
}

/** A big tick button: tap to choose, tap again to take it off. */
export function TickButton({
  on,
  onClick,
  icon,
  children,
  disabled,
}: {
  on: boolean;
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 h-11 px-4 rounded-button border-2 text-sm font-medium transition-colors disabled:opacity-60",
        on
          ? "bg-primary border-primary text-white"
          : "bg-surface border-divider text-text-primary hover:border-text-tertiary",
      )}
    >
      {icon}
      {children}
      {on && <Check className="w-4 h-4" strokeWidth={3} aria-hidden />}
    </button>
  );
}

export const boxCls = (bad?: boolean) =>
  cn(
    "bg-surface-variant border rounded-input h-12 px-3.5 text-[15px] text-text-primary placeholder:text-text-tertiary focus:outline-none w-full font-normal disabled:opacity-60",
    bad ? "border-error focus:border-error" : "border-divider focus:border-primary",
  );

export const labelCls = "block text-text-primary text-sm font-medium mb-1.5";

export function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-error text-xs mt-1.5">{msg}</p> : null;
}

/** A small drawing of a ruled page, so the lines can be recognised by eye. */
export function LinesIcon({ lines, light }: { lines: string; light?: boolean }) {
  const ink = light ? "rgba(255,255,255,.9)" : "#5B77C9";
  const row = (y: number, w = 1) => <line key={y} x1="3" x2="23" y1={y} y2={y} stroke={ink} strokeWidth={w} />;
  const col = (x: number) => <line key={`c${x}`} x1={x} x2={x} y1="3" y2="19" stroke={ink} strokeWidth=".8" />;
  const drawing: Record<string, ReactNode> = {
    "Single line": [6, 11, 16].map((y) => row(y)),
    "Double line": [5, 8, 14, 17].map((y) => row(y)),
    "Four line": [5, 8.5, 12, 15.5].map((y) => row(y, y === 5 || y === 15.5 ? 1.3 : 0.8)),
    Square: [
      [3, 8.3, 13.6, 19].map((y) => row(y, 0.8)),
      [3, 8, 13, 18, 23].map(col),
    ],
    Graph: [
      [3, 6.2, 9.4, 12.6, 15.8, 19].map((y) => row(y, 0.6)),
      [3, 6.3, 9.6, 13, 16.3, 19.6, 23].map(col),
    ],
    Plain: null,
  };
  if (!(lines in drawing)) return null;
  return (
    <svg width="26" height="22" viewBox="0 0 26 22" aria-hidden className="flex-shrink-0">
      <rect x="1" y="1" width="24" height="20" rx="2" fill={light ? "transparent" : "#fff"} stroke={light ? "#fff" : "#C9CDD8"} />
      {drawing[lines]}
    </svg>
  );
}

export function Swatch({ hex, size = 18 }: { hex?: string | null; size?: number }) {
  return (
    <span
      aria-hidden
      className="rounded-full border border-black/15 flex-shrink-0 inline-block"
      style={{ width: size, height: size, backgroundColor: hex ?? "#8A8F9C" }}
    />
  );
}
