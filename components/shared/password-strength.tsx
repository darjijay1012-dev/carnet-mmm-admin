import { cn } from "@/lib/utils/cn";

export const MIN_PASSWORD_LENGTH = 8;

export interface PasswordStrength {
  /** 0 (empty) .. 4 (strong) */
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function passwordStrength(pw: string): PasswordStrength {
  if (!pw) return { score: 0, label: "" };
  if (pw.length < MIN_PASSWORD_LENGTH) return { score: 1, label: "Too short" };
  let variety = 0;
  if (/[a-z]/.test(pw)) variety++;
  if (/[A-Z]/.test(pw)) variety++;
  if (/\d/.test(pw)) variety++;
  if (/[^A-Za-z0-9]/.test(pw)) variety++;
  if (pw.length >= 12 && variety >= 3) return { score: 4, label: "Strong" };
  if (variety >= 3) return { score: 3, label: "Good" };
  return { score: 2, label: "Weak" };
}

const BAR_COLOR: Record<PasswordStrength["score"], string> = {
  0: "bg-divider",
  1: "bg-error",
  2: "bg-warning",
  3: "bg-accent",
  4: "bg-success",
};

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              score >= i ? BAR_COLOR[score] : "bg-divider",
            )}
          />
        ))}
      </div>
      <p className="text-[11.5px] text-text-tertiary mt-1.5">
        {label ? <span className="font-medium text-text-secondary">{label}. </span> : null}
        At least {MIN_PASSWORD_LENGTH} characters; mix upper &amp; lower case, numbers and symbols.
      </p>
    </div>
  );
}
