"use client";

/**
 * The one on/off switch used across the admin panel.
 *
 * Every switch used to be hand-rolled with an `absolute` knob and no `left`
 * offset. Inside a `<button>` (which centres its content) the knob's static
 * position is the middle of the track, so `translate-x-5` pushed it past the
 * right edge. Here the knob is a flex child of a fixed-size track with a
 * constant border, so its travel is exact in both states and nothing can drift.
 *
 * Geometry: 40×22 track, 1px border (transparent when on), 2px padding →
 * 34px of inner width; a 16px knob travels 18px.
 */
export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  tone = "default",
  className = "",
  title,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  /** Accessible name; required because the switch has no visible text. */
  label: string;
  /** `onDark` for switches placed on a coloured card. */
  tone?: "default" | "onDark";
  className?: string;
  title?: string;
}) {
  const track =
    tone === "onDark"
      ? checked
        ? "bg-white/45 border-transparent"
        : "bg-white/10 border-white/30"
      : checked
        ? "bg-accent border-transparent"
        : "bg-surface-variant border-divider";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={(e) => {
        // Switches sit inside clickable rows and <label>s; don't let the row
        // handle the same click a second time.
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex shrink-0 items-center w-10 h-[22px] p-[2px] rounded-pill border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50 disabled:cursor-not-allowed ${track} ${className}`}
    >
      <span
        aria-hidden
        className={`block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? "translate-x-[18px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default Switch;
