import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Calendar, CalendarClock, Clock, Globe } from "lucide-react";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import { getAppointmentPropertySummary } from "../../utils/appointmentPermissions.ts";
import {
  formatAppointmentDateTime,
  formatLocalDateInputValue,
  formatLocalTimeInputValue,
  getBookingDateBounds,
  getLocalTimezoneDisplay,
  parseAppointmentMutationError,
  validateRescheduleDateTime,
} from "../../utils/appointmentValidation.ts";
import { Alert, Button, Input, Modal } from "../common/index.ts";

export interface RescheduleAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onSuccess: (updatedAppointment: Appointment, message: string) => void;
  onRefreshNeeded?: (appointmentId: string) => void;
}

export const RescheduleAppointmentModal = ({
  appointment,
  onClose,
  onSuccess,
  onRefreshNeeded,
}: RescheduleAppointmentModalProps) => {
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [timeError, setTimeError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const dateInputId = useId();
  const timeInputId = useId();
  const formId = useId();

  const { minDate, maxDate } = useMemo(() => getBookingDateBounds(), []);
  const timezoneLabel = useMemo(() => getLocalTimezoneDisplay(), []);

  useEffect(() => {
    if (!appointment) {
      setNewDate("");
      setNewTime("");
      setDateError(undefined);
      setTimeError(undefined);
      setFormError("");
      setIsSubmitting(false);
      submittingRef.current = false;
      return;
    }

    const existing = new Date(appointment.appointmentDate);
    if (
      !Number.isNaN(existing.getTime()) &&
      existing.getTime() > Date.now()
    ) {
      setNewDate(formatLocalDateInputValue(existing));
      setNewTime(formatLocalTimeInputValue(existing));
    } else {
      setNewDate("");
      setNewTime("");
    }
    setDateError(undefined);
    setTimeError(undefined);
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

    const validation = validateRescheduleDateTime(
      newDate,
      newTime,
      appointment.appointmentDate
    );
    if (!validation.valid) {
      setDateError(validation.dateError);
      setTimeError(validation.timeError);
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setDateError(undefined);
    setTimeError(undefined);
    setFormError("");

    try {
      const response = await appointmentService.rescheduleAppointment(
        appointment._id,
        { appointmentDate: validation.isoUtc }
      );
      onSuccess(
        response.appointment,
        "Appointment rescheduled. Its status is now Pending and requires confirmation; the backend may send notification emails."
      );
    } catch (err: unknown) {
      const parsed = parseAppointmentMutationError(err, {
        fallback: "Unable to reschedule this appointment.",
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
      title="Reschedule Appointment"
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
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isSubmitting}
            disabled={!appointment}
            leftIcon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? "Rescheduling..." : "Save New Time"}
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
          <Alert variant="info">
            Rescheduling returns this appointment&apos;s status to{" "}
            <strong className="text-primary">Pending</strong> so the property
            owner can re-confirm the new slot. The backend may send updated
            notification emails.
          </Alert>

          <div className="space-y-1 rounded-xl border border-border bg-background/70 p-3.5 text-sm">
            <p className="text-xs font-medium text-secondary">
              Current scheduled time
            </p>
            <p className="font-semibold text-primary">
              {formatAppointmentDateTime(appointment.appointmentDate)}
            </p>
          </div>

          {formError && (
            <Alert variant="error" onDismiss={() => setFormError("")}>
              {formError}
            </Alert>
          )}

          <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={dateInputId}
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary"
                >
                  <Calendar
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>
                    New Date
                    <span aria-hidden="true" className="ml-0.5 text-error">
                      *
                    </span>
                  </span>
                </label>
                <Input
                  id={dateInputId}
                  name="rescheduleDate"
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={newDate}
                  onChange={(event) => {
                    setNewDate(event.target.value);
                    if (dateError) setDateError(undefined);
                    if (formError) setFormError("");
                  }}
                  error={dateError}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor={timeInputId}
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary"
                >
                  <Clock
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>
                    New Time
                    <span aria-hidden="true" className="ml-0.5 text-error">
                      *
                    </span>
                  </span>
                </label>
                <Input
                  id={timeInputId}
                  name="rescheduleTime"
                  type="time"
                  value={newTime}
                  onChange={(event) => {
                    setNewTime(event.target.value);
                    if (timeError) setTimeError(undefined);
                    if (formError) setFormError("");
                  }}
                  error={timeError}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-secondary">
              <Globe
                className="h-3.5 w-3.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                Must be a future time within 90 days in your local timezone:{" "}
                <strong className="text-primary">{timezoneLabel}</strong>
              </span>
            </p>
          </div>
        </form>
      )}
    </Modal>
  );
};
