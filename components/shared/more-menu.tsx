"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export interface MoreMenuItem {
  label: string;
  hint?: string;
  icon: React.ElementType;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

interface MoreMenuProps {
  /** What it is for, read out and shown when there is no `label`. */
  name: string;
  /** Words on the button; without them it is three dots. */
  label?: string;
  icon?: React.ElementType;
  items: MoreMenuItem[];
}

/** Things needed now and then, kept out of the way behind one button. */
export function MoreMenu({ name, label, icon: Icon = MoreHorizontal, items }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!items.length) return null;
  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        aria-label={label ? undefined : name}
        aria-haspopup="menu"
        aria-expanded={open}
        title={name}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-button text-text-secondary hover:bg-surface-variant transition-colors text-sm font-medium",
          label && "border border-divider bg-surface px-4",
        )}
      >
        <Icon className="w-[18px] h-[18px]" />
        {label}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-1 z-30 w-64 bg-surface rounded-card border border-divider shadow-card-md py-1">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={cn(
                "w-full flex items-start gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-variant disabled:opacity-50",
                item.danger ? "text-error" : "text-text-primary",
              )}
            >
              <item.icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                {item.label}
                {item.hint && <span className="block text-xs text-text-secondary mt-0.5">{item.hint}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
