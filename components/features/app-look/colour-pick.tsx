"use client";

import { Check, Pipette, Wand2 } from "lucide-react";
import type { ReactNode } from "react";

import { inkOn } from "@/lib/utils/photo-colours";
import { cn } from "@/lib/utils/cn";

export interface ReadyColour {
  hex: string;
  name: string;
}

/** Backgrounds that look good with everything the app puts on them. */
export const READY: ReadyColour[] = [
  { hex: "#FFC62E", name: "Yellow" },
  { hex: "#8FE8BF", name: "Mint" },
  { hex: "#A8D5FF", name: "Sky" },
  { hex: "#FFC4DB", name: "Pink" },
  { hex: "#CDC1FF", name: "Lilac" },
  { hex: "#FFCBA6", name: "Peach" },
  { hex: "#97E5EA", name: "Aqua" },
  { hex: "#CBEB8B", name: "Lime" },
  { hex: "#FFB9AE", name: "Coral" },
  { hex: "#D6DCEC", name: "Stone" },
];

function Dot({ hex, name, on, onClick, disabled }: { hex: string; name: string; on: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={name}
      title={name}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "w-11 h-11 rounded-full border-2 border-white flex items-center justify-center transition-shadow disabled:opacity-60",
        on ? "ring-[3px] ring-primary" : "ring-1 ring-divider hover:ring-2 hover:ring-text-tertiary",
      )}
      style={{ background: hex }}
    >
      {on && <Check className="w-5 h-5" strokeWidth={3} style={{ color: inkOn(hex) }} />}
    </button>
  );
}

/**
 * Pick a colour: those that suit the photo first, then ready-made ones, then
 * any colour at all. `auto` adds a choice for leaving it to the app (null).
 */
export function ColourPick({
  label,
  value,
  onChange,
  fromPhoto = [],
  ready = READY,
  auto,
  disabled,
}: {
  label: string;
  value: string | null;
  onChange: (hex: string | null) => void;
  fromPhoto?: string[];
  ready?: ReadyColour[];
  auto?: ReactNode;
  disabled?: boolean;
}) {
  const same = (hex: string) => value?.toUpperCase() === hex.toUpperCase();
  const known = fromPhoto.some(same) || ready.some((r) => same(r.hex));
  return (
    <div role="radiogroup" aria-label={label} className="space-y-3">
      {fromPhoto.length > 0 && (
        <div>
          <p className="text-text-secondary text-[13px] mb-1.5 flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5" /> Goes with the photo
          </p>
          <div className="flex flex-wrap gap-2.5">
            {fromPhoto.map((hex, i) => (
              <Dot key={hex} hex={hex} name={`Goes with the photo, ${i + 1}`} on={same(hex)} onClick={() => onChange(hex)} disabled={disabled} />
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        {auto !== undefined && (
          <button
            type="button"
            role="radio"
            aria-checked={value === null}
            disabled={disabled}
            onClick={() => onChange(null)}
            className={cn(
              "h-11 px-4 rounded-pill border-2 text-sm font-medium transition-colors disabled:opacity-60",
              value === null ? "bg-primary border-primary text-white" : "bg-surface border-divider text-text-primary hover:border-text-tertiary",
            )}
          >
            {auto}
          </button>
        )}
        {ready.map((c) => (
          <Dot key={c.hex} hex={c.hex} name={c.name} on={same(c.hex) && !fromPhoto.some(same)} onClick={() => onChange(c.hex)} disabled={disabled} />
        ))}
        <label
          className={cn(
            "relative h-11 px-4 rounded-pill border-2 text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors",
            value !== null && !known ? "border-primary text-text-primary" : "border-divider text-text-secondary hover:border-text-tertiary",
            disabled && "opacity-60 pointer-events-none",
          )}
        >
          {value !== null && !known ? (
            <span className="w-5 h-5 rounded-full ring-1 ring-divider" style={{ background: value }} />
          ) : (
            <Pipette className="w-4 h-4" />
          )}
          Any colour
          <input
            type="color"
            aria-label={`${label}: any colour`}
            value={value ?? "#8FE8BF"}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
