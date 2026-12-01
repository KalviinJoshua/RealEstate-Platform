import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../utils/cn.ts";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export const Card = ({ children, className, ...props }: CardProps) => {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface shadow-xs",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className, ...props }: CardProps) => {
  return (
    <div
      className={cn("border-b border-border px-6 py-4", className)}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardTitle = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement> & { children: ReactNode }) => {
  return (
    <h3
      className={cn("text-lg font-semibold text-primary", className)}
      {...props}
    >
      {children}
    </h3>
  );
};

export const CardDescription = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement> & { children: ReactNode }) => {
  return (
    <p className={cn("mt-1 text-sm text-secondary", className)} {...props}>
      {children}
    </p>
  );
};

export const CardContent = ({ children, className, ...props }: CardProps) => {
  return (
    <div className={cn("p-6", className)} {...props}>
      {children}
    </div>
  );
};

export const CardFooter = ({ children, className, ...props }: CardProps) => {
  return (
    <div
      className={cn(
        "border-t border-border bg-slate-50/60 px-6 py-4 rounded-b-xl",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
