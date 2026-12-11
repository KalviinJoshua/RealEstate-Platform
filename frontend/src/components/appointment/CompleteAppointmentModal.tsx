import { useEffect, useRef, useState } from "react";
import { Calendar, CheckCheck, User } from "lucide-react";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import { getAppointmentPropertySummary } from "../../utils/appointmentPermissions.ts";
import {
  formatAppointmentDateTime,
  parseAppointmentMutationError,
} from "../../utils/appointmentValidation.ts";
import { Alert, Button, Modal } from "../common/index.ts";

export interface CompleteAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onSuccess: (updatedAppointment: Appointment, message: string) => void;
  onRefreshNeeded?: (appointmentId: string) => void;
}

export const CompleteAppointmentModal = ({
  appointment,
  onClose,
  onSuccess,
  onRefreshNeeded,
}: CompleteAppointmentModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const submittingRef = useRef(false);

  useEffect(() => {
    setErrorMessage("");
    setIsSubmitting(false);
    submittingRef.current = false;
  }, [appointment?._id]);

  const property = appointment
    ? getAppointmentPropertySummary(appointment)
    : null;

  const handleComplete = async () => {
    if (!appointment || submittingRef.current || isSubmitting) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await appointmentService.updateAppointmentStatus(
        appointment._id,
        { status: "completed" }
      );
      onSuccess(
        response.appointment,
        "Appointment marked as completed. The backend may send a completion notification email to the visitor."
      );
    } catch (err: unknown) {
      const parsed = parseAppointmentMutationError(err, {
        fallback: "Unable to mark this appointment as completed.",
      });
      setErrorMessage(parsed.message);
      if (
        parsed.isConflict ||
        parsed.isTimeout ||
        parsed.isNetworkError ||
        parsed.isNotFound
      ) {
        onRefreshNeeded?.(appointment._id);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(appointment)}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Mark Appointment Completed"
      description={property?.title ?? "Completed property viewing"}
      size="sm"
      closeOnBackdropClick={!isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="secondary"
            isLoading={isSubmitting}
            disabled={!appointment}
            onClick={() => void handleComplete()}
            leftIcon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? "Saving..." : "Mark Completed"}
          </Button>
        </>
      }
    >
      {appointment && (
        <div className="space-y-4">
          {errorMessage && (
            <Alert variant="error" onDismiss={() => setErrorMessage("")}>
              {errorMessage}
            </Alert>
          )}

          <div className="space-y-2 rounded-xl border border-border bg-background/70 p-4 text-sm">
            <p className="font-semibold text-primary">
              {property?.title ?? "Property"}
            </p>
            <p className="flex items-center gap-2 text-xs text-secondary">
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Visitor: {appointment.visitorName}</span>
            </p>
            <p className="flex items-center gap-2 text-xs text-primary">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                {formatAppointmentDateTime(appointment.appointmentDate)}
              </span>
            </p>
          </div>

          <Alert variant="warning" title="Terminal status">
            Marking an appointment as <strong>Completed</strong> is permanent
            and cannot be undone or reopened. The backend may send a completion
            notification email to the visitor.
          </Alert>
        </div>
      )}
    </Modal>
  );
};
