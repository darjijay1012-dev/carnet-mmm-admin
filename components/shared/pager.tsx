"use client";

interface PagerProps {
  meta?: { page?: number; totalPages?: number; total?: number };
  onPage: (page: number) => void;
}

/** Next / Back under a long list. Nothing when it all fits on one page. */
export function Pager({ meta, onPage }: PagerProps) {
  const page = meta?.page ?? 1;
  const pages = meta?.totalPages ?? 1;
  if (pages <= 1) return null;
  const btn =
    "h-11 px-4 text-sm font-medium rounded-button border border-divider text-text-primary hover:bg-surface-variant disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-divider">
      <span className="text-sm text-text-secondary">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Back
        </button>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
