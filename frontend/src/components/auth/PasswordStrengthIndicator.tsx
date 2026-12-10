import {
  getPasswordStrength,
  type PasswordStrengthLevel,
} from "../../utils/authValidation.ts";
import { cn } from "../../utils/cn.ts";

export interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

const LEVEL_BAR_COLOR: Record<PasswordStrengthLevel, string> = {
  empty: "bg-slate-200",
  weak: "bg-error",
  fair: "bg-warning",
  good: "bg-accent",
  strong: "bg-success",
};

const LEVEL_TEXT_COLOR: Record<PasswordStrengthLevel, string> = {
  empty: "text-secondary",
  weak: "text-error",
  fair: "text-warning",
  good: "text-accent",
  strong: "text-success",
};

export const PasswordStrengthIndicator = ({
  password,
  className,
}: PasswordStrengthIndicatorProps) => {
  const { level, label, score } = getPasswordStrength(password);

  if (level === "empty") {
    return null;
  }

  return (
    <div className={cn("space-y-1.5", className)} aria-live="polite">
      <div className="flex items-center justify-between text-xs">
        <span className="text-secondary">Password strength</span>
        <span className={cn("font-medium", LEVEL_TEXT_COLOR[level])}>
          {label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              segment <= score ? LEVEL_BAR_COLOR[level] : "bg-slate-200"
            )}
          />
        ))}
      </div>
    </div>
  );
};
