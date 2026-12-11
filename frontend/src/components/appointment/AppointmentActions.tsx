import {
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Eye,
  XCircle,
} from "lucide-react";
import type { Appointment } from "../../types/appointment.ts";
import {
  getAppointmentActionPermissions,
  type AppointmentManagementContext,
} from "../../utils/appointmentPermissions.ts";
import { cn } from "../../utils/cn.ts";
import { Button } from "../common/index.ts";

export interface AppointmentActionsProps {
  appointment: Appointment;
  context: AppointmentManagementContext;
  currentUserId: string | null | undefined;
  onViewDetails?: (appointment: Appointment) => void;
  onConfirm?: (appointment: Appointment) => void;
  onComplete?: (appointment: Appointment) => void;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointment: Appointment) => void;
  isMutatingThisAppointment?: boolean;
  disableAllMutations?: boolean;
  className?: string;
}

export const AppointmentActions = ({
  appointment,
  context,
  currentUserId,
  onViewDetails,
  onConfirm,
  onComplete,
  onReschedule,
  onCancel,
  isMutatingThisAppointment = false,
  disableAllMutations = false,
  className,
}: AppointmentActionsProps) => {
  const permissions = getAppointmentActionPermissions(
    appointment,
    context,
    currentUserId
  );

  const mutationDisabled = isMutatingThisAppointment || disableAllMutations;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {onViewDetails && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(appointment)}
          leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Details
        </Button>
      )}

      {permissions.canConfirm && onConfirm && (
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={mutationDisabled}
          onClick={() => onConfirm(appointment)}
          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Confirm
        </Button>
      )}

      {permissions.canComplete && onComplete && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={mutationDisabled}
          onClick={() => onComplete(appointment)}
          leftIcon={<CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Mark Completed
        </Button>
      )}

      {permissions.canReschedule && onReschedule && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={mutationDisabled}
          onClick={() => onReschedule(appointment)}
          leftIcon={<CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Reschedule
        </Button>
      )}

      {permissions.canCancel && onCancel && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={mutationDisabled}
          onClick={() => onCancel(appointment)}
          leftIcon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
          className="text-error hover:bg-red-50 hover:text-error"
        >
          Cancel
        </Button>
      )}
    </div>
  );
};
