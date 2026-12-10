import type { ReactNode } from "react";
import { Badge } from "../common/index.ts";

export interface AuthFormHeaderProps {
  title: string;
  description: string;
  eyebrow?: string;
  icon?: ReactNode;
}

export const AuthFormHeader = ({
  title,
  description,
  eyebrow,
  icon,
}: AuthFormHeaderProps) => {
  return (
    <div className="space-y-2">
      {(eyebrow || icon) && (
        <div className="flex items-center gap-2">
          {icon && (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-accent">
              {icon}
            </span>
          )}
          {eyebrow && <Badge variant="primary">{eyebrow}</Badge>}
        </div>
      )}
      <h1 className="text-2xl font-bold tracking-tight text-primary">
        {title}
      </h1>
      <p className="text-sm leading-relaxed text-secondary">{description}</p>
    </div>
  );
};
