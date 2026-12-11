import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Calendar, XCircle } from "lucide-react";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import { getAppointmentPropertySummary } from "../../utils/appointmentPermissions.ts";
import {
  formatAppointmentDateTime,
  MAX_CANCELLATION_REASON_LENGTH,
  parseAppointmentMutationError,
  validateCancellationReason,
} from "../../utils/appointmentValidation.ts";
import { Alert, Button, Modal, Textarea } from "../common/index.ts";

export interface CancelAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onSuccess: (updatedAppointment: Appointment, message: string) => void;
  onRefreshNeeded?: (appointmentId: string) => void;
}

export const CancelAppointmentModal = ({
  appointment,
  onClose,
  onSuccess,
  onRefreshNeeded,
}: CancelAppointmentModalProps) => {
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const reasonInputId = useId();
  const formId = useId();

  useEffect(() => {
    setReason("");
    setFieldError(undefined);
    setFormError("");
    setIsSubmitting(false);
    submittingRef.current = false;
  }, [appointment?._id]);

  const property = appointment
    ? getAppointmentPropertySummary(appointment)
    : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!appointment || submittingRef.current || isSubmitting) {
      return;
    }

    const validationError = validateCancellationReason(reason);
    if (validationError) {
      setFieldError(validationError);
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldError(undefined);
    setFormError("");

    try {
      const response = await appointmentService.cancelAppointment(
        appointment._id,
        { cancellationReason: reason.trim() }
      );
      onSuccess(
        response.appointment,
        "Appointment cancelled. The backend may send cancellation notification emails."
      );
    } catch (err: unknown) {
      const parsed = parseAppointmentMutationError(err, {
        fallback: "Unable to cancel this appointment.",
      });
      setFormError(parsed.message);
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
      title="Cancel Appointment"
      description={property?.title ?? "Property viewing appointment"}
      size="md"
      closeOnBackdropClick={!isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Keep Appointment
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            isLoading={isSubmitting}
            disabled={!appointment}
            leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? "Cancelling..." : "Cancel Appointment"}
          </Button>
        </>
      }
    >
      {appointment && (
        <form
          id={formId}
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="space-y-4"
        >
          <Alert variant="warning" title="Cancellation is permanent">
            Cancelled appointments cannot be reopened or confirmed later. A
            reason is required before cancelling, and the backend may send a
            cancellation notification email.
          </Alert>

          <div className="space-y-1 rounded-xl border border-border bg-background/70 p-3.5 text-sm">
            <p className="font-semibold text-primary">
              {property?.title ?? "Property"}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-secondary">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                {formatAppointmentDateTime(appointment.appointmentDate)}
              </span>
            </p>
          </div>

          {formError && (
            <Alert variant="error" onDismiss={() => setFormError("")}>
              {formError}
            </Alert>
          )}

          <div className="space-y-1">
            <Textarea
              id={reasonInputId}
              name="cancellationReason"
              rows={3}
              maxLength={MAX_CANCELLATION_REASON_LENGTH}
              label="Reason for cancellation"
              placeholder="Explain why this viewing needs to be cancelled (1–500 characters)..."
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (fieldError) setFieldError(undefined);
                if (formError) setFormError("");
              }}
              error={fieldError}
              disabled={isSubmitting}
              required
            />
            <div className="flex justify-between text-xs text-secondary tabular-nums">
              <span>Trimmed length must be 1–500 characters.</span>
              <span>
                {reason.trim().length} / {MAX_CANCELLATION_REASON_LENGTH}
              </span>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};
