import { AlertCircle, Check, Circle } from "lucide-react";
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  getPasswordRequirementsStatus,
  MIN_PASSWORD_LENGTH,
} from "../../utils/authValidation.ts";
import { cn } from "../../utils/cn.ts";

export interface PasswordRequirementsProps {
  password: string;
  id?: string;
  className?: string;
}

export const PasswordRequirements = ({
  password,
  id,
  className,
}: PasswordRequirementsProps) => {
  const { hasValue, minLengthMet, maxBytesMet, utf8Bytes } =
    getPasswordRequirementsStatus(password);

  return (
    <div
      id={id}
      className={cn(
        "rounded-lg border border-border bg-background/70 px-3 py-2.5 text-xs",
        className
      )}
    >
      <p className="font-medium text-primary">Password requirements</p>
      <ul className="mt-1.5 space-y-1">
        <li
          className={cn(
            "flex items-center gap-2 transition-colors",
            minLengthMet ? "text-success" : "text-secondary"
          )}
        >
          {minLengthMet ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>At least {MIN_PASSWORD_LENGTH} characters</span>
        </li>

        <li
          className={cn(
            "flex items-center justify-between gap-2 transition-colors",
            !maxBytesMet
              ? "text-error"
              : hasValue
                ? "text-success"
                : "text-secondary"
          )}
        >
          <span className="flex items-center gap-2">
            {!maxBytesMet ? (
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
            ) : hasValue ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>Maximum {BCRYPT_MAX_PASSWORD_BYTES} UTF-8 bytes</span>
          </span>

          {(utf8Bytes > 56 || !maxBytesMet) && (
            <span className="tabular-nums font-medium">
              {utf8Bytes}/{BCRYPT_MAX_PASSWORD_BYTES}
            </span>
          )}
        </li>
      </ul>
    </div>
  );
};
