"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/**
 * Shown in place of a list when the request behind it failed.
 *
 * This exists because a failed request used to be indistinguishable from an
 * empty result: the Customer List rendered "No customers found" while the API
 * was returning 400 and 22 customers existed. An error has to look like an
 * error, and it has to offer a way out.
 *
 * The message is deliberately not the raw error — status codes and backend
 * text mean nothing to a shop owner — but `detail` carries it for anyone who
 * needs to report the problem.
 */
export function QueryError({
  title = "Couldn't load this",
  description = "The server didn't answer. Check your connection and try again.",
  detail,
  onRetry,
  retrying = false,
  className,
}: {
  title?: string;
  description?: string;
  detail?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center py-14 px-6 text-center",
        className,
      )}
    >
      <div className="w-11 h-11 rounded-full bg-error-surface flex items-center justify-center mb-3">
        <AlertTriangle className="w-5 h-5 text-error" />
      </div>
      <p className="text-text-primary font-semibold text-base">{title}</p>
      <p className="text-text-tertiary text-sm mt-1 max-w-sm">{description}</p>
      {detail && (
        <p className="text-text-tertiary/70 text-xs mt-2 max-w-sm break-words">{detail}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <RefreshCw className={cn("w-4 h-4", retrying && "animate-spin")} />
          {retrying ? "Retrying…" : "Try again"}
        </button>
      )}
    </div>
  );
}

/** Rows of shimmering placeholder, so a slow list reads as loading. */
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-divider" aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 h-[52px] px-4">
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className="h-3 rounded bg-surface-variant animate-pulse"
              style={{ width: c === 0 ? "22%" : `${Math.max(10, 18 - c * 2)}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Block skeleton for form-shaped pages such as Settings. */
export function FormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-3 w-32 rounded bg-surface-variant animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-surface-variant animate-pulse" />
        </div>
      ))}
    </div>
  );
}
