import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import { isRequestCanceled } from "../../services/api.ts";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Appointment } from "../../types/appointment.ts";
import {
  getAppointmentActionPermissions,
  getAppointmentPropertySummary,
  isGuestAppointment,
  type AppointmentManagementContext,
} from "../../utils/appointmentPermissions.ts";
import {
  formatAppointmentDateTime,
  getSafeAppointmentApiErrorMessage,
} from "../../utils/appointmentValidation.ts";
import {
  formatFullAddress,
  formatListingTypeLabel,
  formatPropertyPrice,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  isValidMongoObjectId,
} from "../../utils/propertyFormat.ts";
import {
  Alert,
  Badge,
  Button,
  ErrorState,
  LoadingSkeleton,
  Modal,
} from "../common/index.ts";
import { AppointmentActions } from "./AppointmentActions.tsx";
import { AppointmentStatusBadge } from "./AppointmentStatusBadge.tsx";

export interface AppointmentDetailsModalProps {
  appointmentId: string | null;
  context: AppointmentManagementContext;
  currentUserId: string | null | undefined;
  onClose: () => void;
  onConfirm?: (appointment: Appointment) => void;
  onComplete?: (appointment: Appointment) => void;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointment: Appointment) => void;
  mutatingAppointmentId?: string | null;
  refreshTrigger?: number;
}

export const AppointmentDetailsModal = ({
  appointmentId,
  context,
  currentUserId,
  onClose,
  onConfirm,
  onComplete,
  onReschedule,
  onCancel,
  mutatingAppointmentId = null,
  refreshTrigger = 0,
}: AppointmentDetailsModalProps) => {
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  const requestIdRef = useRef(0);

  useEffect(() => {
    setCopyStatus("idle");
  }, [appointmentId]);

  useEffect(() => {
    if (!appointmentId) {
      setAppointment(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    if (!isValidMongoObjectId(appointmentId)) {
      setAppointment(null);
      setIsLoading(false);
      setError("Invalid appointment reference ID.");
      return;
    }

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    appointmentService
      .getAppointmentById(appointmentId, { signal: controller.signal })
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setAppointment(response.appointment);
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== requestId || isRequestCanceled(err)) {
          return;
        }
        setAppointment(null);
        setError(
          getSafeAppointmentApiErrorMessage(
            err,
            "Unable to load appointment details."
          )
        );
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [appointmentId, retryTick, refreshTrigger]);

  const handleCopyId = async () => {
    if (!appointment) return;
    try {
      if (!navigator.clipboard?.writeText) {
        setCopyStatus("failed");
        return;
      }
      await navigator.clipboard.writeText(appointment._id);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  const property = appointment
    ? getAppointmentPropertySummary(appointment)
    : null;
  const isAvailable = property?.status === "available";
  const permissions = appointment
    ? getAppointmentActionPermissions(appointment, context, currentUserId)
    : null;

  return (
    <Modal
      isOpen={Boolean(appointmentId)}
      onClose={onClose}
      title="Appointment Details"
      description={
        appointment
          ? `Reference ${appointment._id}`
          : "Protected appointment record"
      }
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          {appointment ? (
            <AppointmentActions
              appointment={appointment}
              context={context}
              currentUserId={currentUserId}
              onConfirm={onConfirm}
              onComplete={onComplete}
              onReschedule={onReschedule}
              onCancel={onCancel}
              isMutatingThisAppointment={
                mutatingAppointmentId === appointment._id
              }
              disableAllMutations={Boolean(
                mutatingAppointmentId &&
                  mutatingAppointmentId !== appointment._id
              )}
            />
          ) : (
            <span />
          )}

          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading appointment details"
          className="space-y-4"
        >
          <LoadingSkeleton className="h-6 w-40" />
          <LoadingSkeleton className="h-24 w-full rounded-xl" />
          <LoadingSkeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load appointment details"
          message={error}
          onRetry={
            appointmentId && isValidMongoObjectId(appointmentId)
              ? () => setRetryTick((tick) => tick + 1)
              : undefined
          }
        />
      ) : appointment ? (
        <div className="space-y-5">
          {/* Reference & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-secondary">
                Appointment Reference ID
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-primary break-all">
                  {appointment._id}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyId()}
                  aria-label="Copy appointment reference ID"
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {copyStatus === "copied" ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-success"
                        aria-hidden="true"
                      />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              {copyStatus === "failed" && (
                <p role="status" className="text-xs text-warning">
                  Clipboard unavailable. Copy the ID manually.
                </p>
              )}
            </div>

            <AppointmentStatusBadge status={appointment.status} />
          </div>

          {permissions?.statusHint && (
            <Alert variant="info">{permissions.statusHint}</Alert>
          )}

          {/* Schedule & Property */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-border p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-secondary uppercase">
                <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Scheduled Viewing</span>
              </h4>
              <p className="text-sm font-semibold text-primary">
                {formatAppointmentDateTime(appointment.appointmentDate)}
              </p>
              <div className="space-y-1 border-t border-border pt-2 text-xs text-secondary">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Requested: {formatAppointmentDateTime(appointment.createdAt)}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Last updated:{" "}
                    {formatAppointmentDateTime(appointment.updatedAt)}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-secondary uppercase">
                <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Property</span>
              </h4>
              {property ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {isAvailable ? (
                      <Link
                        to={`/properties/${encodeURIComponent(property._id)}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      >
                        <span>{property.title}</span>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-primary">
                        {property.title}
                      </span>
                    )}
                    {!isAvailable && (
                      <Badge variant="neutral">
                        {formatPropertyStatusLabel(property.status)}
                      </Badge>
                    )}
                  </div>
                  <p className="flex items-start gap-1.5 text-xs text-secondary">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{formatFullAddress(property.location)}</span>
                  </p>
                  <p className="text-xs font-medium text-primary">
                    {formatPropertyTypeLabel(property.propertyType)} &bull;{" "}
                    {formatListingTypeLabel(property.listingType)} &bull;{" "}
                    {formatPropertyPrice(property.price)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-secondary">
                  The associated property record is no longer available.
                </p>
              )}
            </div>
          </div>

          {/* Visitor Information */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-secondary uppercase">
                <User className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Visitor Contact Details</span>
              </h4>
              {isGuestAppointment(appointment) && (
                <Badge variant="neutral">Guest Booking</Badge>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-secondary">Name</dt>
                <dd className="mt-0.5 font-medium text-primary">
                  {appointment.visitorName}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-secondary">
                  <Mail className="h-3 w-3" aria-hidden="true" />
                  <span>Email</span>
                </dt>
                <dd className="mt-0.5 break-all font-medium text-primary">
                  {appointment.visitorEmail}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-secondary">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  <span>Phone</span>
                </dt>
                <dd className="mt-0.5 font-medium text-primary">
                  {appointment.visitorPhone}
                </dd>
              </div>
            </dl>
          </div>

          {/* Optional Message */}
          {appointment.message && (
            <div className="space-y-1.5 rounded-xl border border-border bg-background/60 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-secondary uppercase">
                <MessageSquare
                  className="h-3.5 w-3.5 text-accent"
                  aria-hidden="true"
                />
                <span>Visitor Message</span>
              </h4>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-primary">
                {appointment.message}
              </p>
            </div>
          )}

          {/* Cancellation Reason */}
          {appointment.cancellationReason && (
            <Alert variant="error" title="Cancellation Reason">
              <p className="whitespace-pre-wrap">
                {appointment.cancellationReason}
              </p>
            </Alert>
          )}
        </div>
      ) : null}
    </Modal>
  );
};
