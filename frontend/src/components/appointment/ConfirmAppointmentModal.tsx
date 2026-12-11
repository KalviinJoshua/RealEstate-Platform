import { useEffect, useRef, useState } from "react";
import { Calendar, CheckCircle2, User } from "lucide-react";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import { getAppointmentPropertySummary } from "../../utils/appointmentPermissions.ts";
import {
  formatAppointmentDateTime,
  parseAppointmentMutationError,
} from "../../utils/appointmentValidation.ts";
import { Alert, Button, Modal } from "../common/index.ts";

export interface ConfirmAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onSuccess: (updatedAppointment: Appointment, message: string) => void;
  onRefreshNeeded?: (appointmentId: string) => void;
}

export const ConfirmAppointmentModal = ({
  appointment,
  onClose,
  onSuccess,
  onRefreshNeeded,
}: ConfirmAppointmentModalProps) => {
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

  const handleConfirm = async () => {
    if (!appointment || submittingRef.current || isSubmitting) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await appointmentService.updateAppointmentStatus(
        appointment._id,
        { status: "confirmed" }
      );
      onSuccess(
        response.appointment,
        "Appointment confirmed. The backend may send an email notification to the visitor."
      );
    } catch (err: unknown) {
      const parsed = parseAppointmentMutationError(err, {
        fallback: "Unable to confirm this appointment.",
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
      title="Confirm Viewing Appointment"
      description={property?.title ?? "Property viewing request"}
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
            variant="primary"
            isLoading={isSubmitting}
            disabled={!appointment}
            onClick={() => void handleConfirm()}
            leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? "Confirming..." : "Confirm Appointment"}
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

          <Alert variant="info">
            Confirming marks this appointment as{" "}
            <strong className="text-primary">Confirmed</strong>. The backend may
            send a confirmation email with viewing instructions to the visitor.
          </Alert>
        </div>
      )}
    </Modal>
  );
};
