"use client";

import { ChevronDown, ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { styleOf, type ChoiceGroup, type TextField } from "@/lib/utils/product-choices";
import { LinesIcon, Swatch } from "./ui";

/** One choice as the customer sees it in the app: buttons, colours, a dropdown list or pictures. */
export function PickView({ group, picked, onPick }: { group: ChoiceGroup; picked?: string; onPick: (value: string) => void }) {
  const style = styleOf(group);
  return (
    <div>
      <p className="text-text-primary text-xs font-semibold">{group.label || "Name of the choice"}</p>
      {group.note && <p className="text-text-secondary text-[11px] leading-snug mt-0.5">{group.note}</p>}
      <div className="mt-1.5">
        {style === "list" ? (
          <label className="relative block">
            <select
              aria-label={group.label}
              value={picked ?? ""}
              onChange={(e) => onPick(e.target.value)}
              className="w-full h-10 pl-3 pr-9 rounded-input bg-surface-variant text-text-primary text-sm font-medium appearance-none focus:outline-none"
            >
              {group.values.map((v) => (
                <option key={v.value}>{v.value}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-text-secondary absolute right-3 top-3 pointer-events-none" />
          </label>
        ) : style === "photos" ? (
          <div className="grid grid-cols-4 gap-1.5">
            {group.values.map((v) => (
              <button key={v.value} type="button" aria-pressed={picked === v.value} onClick={() => onPick(v.value)} className="text-center">
                <span
                  className={cn(
                    "aspect-square w-full rounded-lg overflow-hidden bg-surface-variant flex items-center justify-center border-2",
                    picked === v.value ? "border-primary" : "border-transparent",
                  )}
                >
                  {v.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v.images[0]} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-text-tertiary" />
                  )}
                </span>
                <span className="block text-[10px] leading-tight mt-1 text-text-primary truncate">{v.value}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {group.values.map((v) => {
              const on = picked === v.value;
              return (
                <button
                  key={v.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(v.value)}
                  className={cn(
                    "h-8 px-2.5 rounded-pill text-xs font-medium inline-flex items-center gap-1.5",
                    on ? "bg-primary text-white" : "bg-surface-variant text-text-primary",
                  )}
                >
                  {style === "colors" && <Swatch hex={v.hex} size={13} />}
                  {group.key === "lines" && <LinesIcon lines={v.value} light={on} />}
                  {v.value}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** What the customer writes, as they see it. */
export function WriteView({ field }: { field: TextField }) {
  return (
    <div>
      <p className="text-text-primary text-xs font-semibold">
        {field.label || "Name of the choice"}
        {!field.required && <span className="font-normal text-text-secondary"> (optional)</span>}
      </p>
      {field.note && <p className="text-text-secondary text-[11px] leading-snug mt-0.5">{field.note}</p>}
      <input
        aria-label={field.label}
        maxLength={field.max}
        placeholder="They write here"
        className="mt-1.5 w-full h-10 px-3 rounded-input bg-surface-variant text-text-primary text-sm placeholder:text-text-tertiary focus:outline-none"
      />
      <p className="text-text-secondary text-[11px] mt-1">Up to {field.max} letters</p>
    </div>
  );
}
