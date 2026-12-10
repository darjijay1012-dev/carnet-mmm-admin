import { LucideIcon } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  trend: string;
  trendType: "up" | "down" | "warning" | "error" | "link" | "neutral";
  icon: LucideIcon;
  iconColor?: string;
  onClick?: () => void;
}

export function KpiCard({ label, value, trend, trendType, icon: Icon, iconColor, onClick }: KpiCardProps) {
  const trendColor =
    trendType === "up" ? "#2D9B4E" :
    trendType === "down" ? "#E63946" :
    trendType === "error" ? "#E63946" :
    trendType === "link" ? "#E8A020" :
    trendType === "neutral" ? "#9298A8" :
    "#F59E0B";

  const showPill = trendType === "warning";
  const clickable = typeof onClick === "function";

  return (
    <div
      className={`bg-surface rounded-card shadow-card p-5 relative${
        clickable ? " cursor-pointer hover:shadow-md transition-shadow" : ""
      }`}
      style={{ minHeight: 120 }}
      onClick={clickable ? onClick : undefined}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      {/* Icon — absolute top-right per design */}
      <div className="absolute top-5 right-5 opacity-90">
        <Icon style={{ width: 28, height: 28, color: iconColor ?? "#E8A020", strokeWidth: 1.8 }} />
      </div>

      {/* Content */}
      <p className="text-text-secondary font-medium" style={{ fontSize: 12 }}>{label}</p>
      <p
        className={trendType === "error" ? "text-error" : "text-text-primary"}
        style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.1, marginTop: 6, letterSpacing: -0.8 }}
      >
        {value}
      </p>
      <div style={{ marginTop: 10 }}>
        {showPill ? (
          <span
            style={{
              display: "inline-block",
              padding: "3px 8px",
              borderRadius: 100,
              backgroundColor: "#FFF8E6",
              color: "#F59E0B",
              fontSize: 11,
              fontWeight: 500,
            }}
          >
            {trend}
          </span>
        ) : (
          <span
            style={{ fontSize: 12, color: trendColor, fontWeight: 500, cursor: clickable ? "pointer" : "default" }}
          >
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
