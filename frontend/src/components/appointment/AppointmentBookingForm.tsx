import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Calendar, Clock, Edit3, Globe, Info, Send } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.ts";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import type { PropertyStatus } from "../../types/property.ts";
import {
  getBookingDateBounds,
  getLocalTimezoneDisplay,
  MAX_APPOINTMENT_MESSAGE_LENGTH,
  MAX_VISITOR_NAME_LENGTH,
  parseAndValidateAppointmentDateTime,
  parseAppointmentApiError,
  validateAppointmentMessage,
  validateVisitorEmail,
  validateVisitorName,
  validateVisitorPhone,
} from "../../utils/appointmentValidation.ts";
import { normalizeEmail } from "../../utils/authValidation.ts";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Spinner,
  Textarea,
} from "../common/index.ts";
import { AppointmentBookingSuccess } from "./AppointmentBookingSuccess.tsx";

export interface AppointmentBookingFormProps {
  propertyId: string;
  propertyTitle: string;
  propertyOwnerId: string | null;
  propertyStatus: PropertyStatus;
}

interface BookingFieldErrors {
  visitorName?: string;
  visitorEmail?: string;
  visitorPhone?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  message?: string;
}

export const AppointmentBookingForm = ({
  propertyId,
  propertyTitle,
  propertyOwnerId,
  propertyStatus,
}: AppointmentBookingFormProps) => {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const location = useLocation();

  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [message, setMessage] = useState("");

  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [requiresRelogin, setRequiresRelogin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdAppointment, setCreatedAppointment] =
    useState<Appointment | null>(null);

  const submittingRef = useRef(false);
  const prefilledUserIdRef = useRef<string | null>(null);

  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const dateId = useId();
  const timeId = useId();
  const messageId = useId();

  const { minDate, maxDate } = useMemo(() => getBookingDateBounds(), []);
  const timezoneLabel = useMemo(() => getLocalTimezoneDisplay(), []);

  // Prefill from authenticated user profile once auth restoration completes.
  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (isAuthenticated && user) {
      if (prefilledUserIdRef.current !== user.id) {
        prefilledUserIdRef.current = user.id;
        setVisitorName((prev) => (prev.trim().length > 0 ? prev : user.fullName));
        setVisitorEmail(user.email);
        if (user.phone) {
          setVisitorPhone((prev) =>
            prev.trim().length > 0 ? prev : (user.phone ?? "")
          );
        }
      } else {
        setVisitorEmail(user.email);
      }
    } else if (prefilledUserIdRef.current !== null) {
      prefilledUserIdRef.current = null;
      setVisitorEmail("");
    }
  }, [isAuthLoading, isAuthenticated, user]);

  const clearFieldError = (field: keyof BookingFieldErrors) => {
    if (formError) setFormError("");
    if (requiresRelogin) setRequiresRelogin(false);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  if (isAuthLoading) {
    return (
      <Card className="shadow-sm">
        <CardContent className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-6">
          <Spinner size="md" label="Preparing viewing request form" />
          <p className="text-xs text-secondary">
            Checking account session...
          </p>
        </CardContent>
      </Card>
    );
  }

  const isOwner = Boolean(
    isAuthenticated &&
      user?.id &&
      propertyOwnerId &&
      user.id === propertyOwnerId
  );

  if (isOwner) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Your Property Listing</CardTitle>
          <CardDescription>
            Manage details and incoming viewing appointments for this property.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="info">
            Property owners cannot book viewing appointments for their own
            properties.
          </Alert>
          <Link
            to={`/dashboard/properties/${encodeURIComponent(propertyId)}/edit`}
            className="block"
          >
            <Button
              variant="outline"
              fullWidth
              leftIcon={<Edit3 className="h-4 w-4" aria-hidden="true" />}
            >
              Edit Property Listing
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (propertyStatus !== "available") {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Viewing Unavailable</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="warning">
            Appointments can only be requested for properties with an available
            status.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (createdAppointment) {
    return (
      <AppointmentBookingSuccess
        appointment={createdAppointment}
        propertyTitle={propertyTitle}
        isAuthenticated={isAuthenticated}
      />
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    const effectiveEmail =
      isAuthenticated && user ? user.email : visitorEmail;

    const nameError = validateVisitorName(visitorName);
    const emailError = validateVisitorEmail(effectiveEmail);
    const phoneError = validateVisitorPhone(visitorPhone);
    const messageError = validateAppointmentMessage(message);
    const dateTimeResult = parseAndValidateAppointmentDateTime(
      appointmentDate,
      appointmentTime
    );

    if (
      nameError ||
      emailError ||
      phoneError ||
      messageError ||
      !dateTimeResult.valid
    ) {
      setFieldErrors({
        visitorName: nameError,
        visitorEmail: emailError,
        visitorPhone: phoneError,
        appointmentDate: !dateTimeResult.valid
          ? dateTimeResult.dateError
          : undefined,
        appointmentTime: !dateTimeResult.valid
          ? dateTimeResult.timeError
          : undefined,
        message: messageError,
      });
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError("");
    setRequiresRelogin(false);

    const trimmedMessage = message.trim();

    try {
      const response = await appointmentService.createAppointment({
        propertyId,
        visitorName: visitorName.trim(),
        visitorEmail: normalizeEmail(effectiveEmail),
        visitorPhone: visitorPhone.trim(),
        appointmentDate: dateTimeResult.isoUtc,
        ...(trimmedMessage.length > 0 ? { message: trimmedMessage } : {}),
      });
      setCreatedAppointment(response.appointment);
    } catch (error) {
      const parsed = parseAppointmentApiError(error, { isAuthenticated });
      setFormError(parsed.formError);
      setRequiresRelogin(parsed.isSessionExpired);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const loginState = {
    from: `${location.pathname}${location.search}`,
  };

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle>Request a Property Viewing</CardTitle>
        <CardDescription>
          Choose a preferred date and time within the next 90 days.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isAuthenticated && (
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-primary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <p className="leading-relaxed">
              Booking as a guest.{" "}
              <Link
                to="/login"
                state={loginState}
                className="font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Sign in
              </Link>{" "}
              before submitting if you want to manage upcoming requests from your
              account dashboard.
            </p>
          </div>
        )}

        {formError && (
          <Alert
            variant="error"
            onDismiss={() => {
              setFormError("");
              setRequiresRelogin(false);
            }}
          >
            <div className="space-y-2">
              <p>{formError}</p>
              {requiresRelogin && (
                <Link
                  to="/login"
                  state={loginState}
                  className="inline-block font-semibold text-accent underline"
                >
                  Sign in again
                </Link>
              )}
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id={nameId}
            name="visitorName"
            type="text"
            autoComplete="name"
            maxLength={MAX_VISITOR_NAME_LENGTH}
            label="Full name"
            placeholder="Alex Morgan"
            value={visitorName}
            onChange={(event) => {
              setVisitorName(event.target.value);
              clearFieldError("visitorName");
            }}
            error={fieldErrors.visitorName}
            disabled={isSubmitting}
            required
          />

          <Input
            id={emailId}
            name="visitorEmail"
            type="email"
            inputMode="email"
            autoComplete="email"
            label="Email address"
            placeholder="you@example.com"
            value={isAuthenticated && user ? user.email : visitorEmail}
            onChange={(event) => {
              if (!isAuthenticated) {
                setVisitorEmail(event.target.value);
                clearFieldError("visitorEmail");
              }
            }}
            readOnly={isAuthenticated}
            helperText={
              isAuthenticated
                ? "Viewing updates will be sent to your signed-in account email."
                : undefined
            }
            error={fieldErrors.visitorEmail}
            disabled={isSubmitting}
            className={isAuthenticated ? "bg-slate-50 text-secondary" : undefined}
            required
          />

          <Input
            id={phoneId}
            name="visitorPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            label="Phone number"
            placeholder="+91 98765 43210"
            value={visitorPhone}
            onChange={(event) => {
              setVisitorPhone(event.target.value);
              clearFieldError("visitorPhone");
            }}
            error={fieldErrors.visitorPhone}
            disabled={isSubmitting}
            required
          />

          <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={dateId}
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary"
                >
                  <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    Date
                    <span aria-hidden="true" className="ml-0.5 text-error">
                      *
                    </span>
                  </span>
                </label>
                <Input
                  id={dateId}
                  name="appointmentDate"
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={appointmentDate}
                  onChange={(event) => {
                    setAppointmentDate(event.target.value);
                    clearFieldError("appointmentDate");
                  }}
                  error={fieldErrors.appointmentDate}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor={timeId}
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary"
                >
                  <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    Time
                    <span aria-hidden="true" className="ml-0.5 text-error">
                      *
                    </span>
                  </span>
                </label>
                <Input
                  id={timeId}
                  name="appointmentTime"
                  type="time"
                  value={appointmentTime}
                  onChange={(event) => {
                    setAppointmentTime(event.target.value);
                    clearFieldError("appointmentTime");
                  }}
                  error={fieldErrors.appointmentTime}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-secondary">
              <Globe className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                Local timezone: <strong className="text-primary">{timezoneLabel}</strong>
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <Textarea
              id={messageId}
              name="message"
              rows={3}
              maxLength={MAX_APPOINTMENT_MESSAGE_LENGTH}
              label="Message (optional)"
              placeholder="Share preferred viewing details or questions for the owner..."
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                clearFieldError("message");
              }}
              error={fieldErrors.message}
              disabled={isSubmitting}
            />
            <div className="flex justify-end text-xs text-secondary tabular-nums">
              {message.length} / {MAX_APPOINTMENT_MESSAGE_LENGTH}
            </div>
          </div>

          <Button
            type="submit"
            variant="secondary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting ? "Submitting request..." : "Request Viewing"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
