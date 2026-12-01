import type { ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { cn } from "../../utils/cn.ts";

export type AlertVariant = "info" | "success" | "warning" | "error";

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: ReactNode }
> = {
  info: {
    container: "border-blue-200 bg-blue-50 text-blue-950",
    icon: <Info className="h-5 w-5 text-accent" aria-hidden="true" />,
  },
  success: {
    container: "border-green-200 bg-green-50 text-green-950",
    icon: (
      <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
    ),
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-950",
    icon: (
      <AlertTriangle className="h-5 w-5 text-warning" aria-hidden="true" />
    ),
  },
  error: {
    container: "border-red-200 bg-red-50 text-red-950",
    icon: <AlertCircle className="h-5 w-5 text-error" aria-hidden="true" />,
  },
};

export const Alert = ({
  variant = "info",
  title,
  children,
  onDismiss,
  className,
}: AlertProps) => {
  const style = VARIANT_STYLES[variant];
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        style.container,
        className
      )}
    >
      <span className="mt-0.5 shrink-0">{style.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5" : undefined}>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="shrink-0 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
