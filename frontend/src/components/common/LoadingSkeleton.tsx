import { cn } from "../../utils/cn.ts";

export interface LoadingSkeletonProps {
  className?: string;
}

export const LoadingSkeleton = ({ className }: LoadingSkeletonProps) => {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-slate-200", className)}
    />
  );
};

export const CardSkeleton = () => {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-xs"
    >
      <LoadingSkeleton className="h-44 w-full rounded-lg" />
      <div className="mt-4 space-y-2.5">
        <LoadingSkeleton className="h-5 w-3/4" />
        <LoadingSkeleton className="h-4 w-1/2" />
        <div className="flex gap-2 pt-2">
          <LoadingSkeleton className="h-4 w-16" />
          <LoadingSkeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
};
