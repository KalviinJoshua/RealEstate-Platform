import { CheckCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import type { AppointmentStatus } from "../../types/appointment.ts";
import { APPOINTMENT_STATUS_META } from "../../utils/appointmentPermissions.ts";
import { cn } from "../../utils/cn.ts";
import { Badge } from "../common/index.ts";

export interface AppointmentStatusBadgeProps {
  status: AppointmentStatus;
  className?: string;
}

const STATUS_ICONS = {
  pending: Clock,
  confirmed: CheckCircle2,
  cancelled: XCircle,
  completed: CheckCheck,
} as const;

export const AppointmentStatusBadge = ({
  status,
  className,
}: AppointmentStatusBadgeProps) => {
  const meta = APPOINTMENT_STATUS_META[status] ?? {
    label: status,
    badgeVariant: "neutral" as const,
  };
  const Icon = STATUS_ICONS[status] ?? Clock;

  return (
    <Badge
      variant={meta.badgeVariant}
      className={cn("gap-1.5 font-semibold", className)}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
};
