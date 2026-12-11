import { useState } from "react";
import {
  Building2,
  Calendar,
  ExternalLink,
  Hash,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Appointment } from "../../types/appointment.ts";
import {
  getAppointmentActionPermissions,
  getAppointmentPropertySummary,
  isGuestAppointment,
  type AppointmentManagementContext,
} from "../../utils/appointmentPermissions.ts";
import { formatAppointmentDateTime } from "../../utils/appointmentValidation.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatListingTypeLabel,
  formatPropertyLocation,
  formatPropertyPrice,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getSafeImageUrl,
} from "../../utils/propertyFormat.ts";
import { Badge } from "../common/index.ts";
import { AppointmentActions } from "./AppointmentActions.tsx";
import { AppointmentStatusBadge } from "./AppointmentStatusBadge.tsx";

export interface AppointmentCardProps {
  appointment: Appointment;
  context: AppointmentManagementContext;
  currentUserId: string | null | undefined;
  onViewDetails: (appointment: Appointment) => void;
  onConfirm?: (appointment: Appointment) => void;
  onComplete?: (appointment: Appointment) => void;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointment: Appointment) => void;
  isMutatingThisAppointment?: boolean;
  disableAllMutations?: boolean;
  className?: string;
}

export const AppointmentCard = ({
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
}: AppointmentCardProps) => {
  const property = getAppointmentPropertySummary(appointment);
  const rawCoverUrl = property?.images?.[0]?.url ?? null;
  const safeCoverUrl = getSafeImageUrl(rawCoverUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(safeCoverUrl && failedUrl !== safeCoverUrl);
  const isAvailable = property?.status === "available";
  const publicPropertyPath = property
    ? `/properties/${encodeURIComponent(property._id)}`
    : null;

  const propertyTitle = property?.title ?? "Property no longer available";
  const propertyLocation = property
    ? formatPropertyLocation(property.location)
    : "Location unavailable";

  const permissions = getAppointmentActionPermissions(
    appointment,
    context,
    currentUserId
  );

  const showGuestBadge =
    context === "incoming" && isGuestAppointment(appointment);

  return (
    <article
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-sm",
        className
      )}
    >
      <div className="flex flex-col md:flex-row">
        {/* Property Cover Thumbnail */}
        <div className="relative aspect-[16/10] w-full shrink-0 bg-slate-100 md:aspect-auto md:w-52">
          {showImage && safeCoverUrl ? (
            <img
              src={safeCoverUrl}
              alt={`${propertyTitle} cover`}
              loading="lazy"
              decoding="async"
              onError={() => setFailedUrl(safeCoverUrl)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[148px] w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/70 px-3 text-center">
              <Building2 className="h-6 w-6 text-secondary" aria-hidden="true" />
              <span className="text-xs font-medium text-secondary">
                {property
                  ? formatPropertyTypeLabel(property.propertyType)
                  : "Unavailable"}
              </span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5">
            <AppointmentStatusBadge status={appointment.status} />
          </div>
        </div>

        {/* Main Appointment Content */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          <div className="space-y-3">
            {/* Property Header */}
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-secondary">
                  {property ? (
                    <>
                      <span className="font-medium">
                        {formatPropertyTypeLabel(property.propertyType)}
                      </span>
                      <span aria-hidden="true">&bull;</span>
                      <span>{formatListingTypeLabel(property.listingType)}</span>
                      <span aria-hidden="true">&bull;</span>
                      <span className="font-semibold text-primary">
                        {formatPropertyPrice(property.price)}
                      </span>
                      {!isAvailable && (
                        <>
                          <span aria-hidden="true">&bull;</span>
                          <Badge variant="neutral">
                            {formatPropertyStatusLabel(property.status)}
                          </Badge>
                        </>
                      )}
                    </>
                  ) : (
                    <span>Property record unavailable</span>
                  )}
                </div>

                <h3 className="truncate text-base font-semibold text-primary">
                  {isAvailable && publicPropertyPath ? (
                    <Link
                      to={publicPropertyPath}
                      className="inline-flex max-w-full items-center gap-1.5 rounded hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span className="truncate">{propertyTitle}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-secondary"
                        aria-hidden="true"
                      />
                    </Link>
                  ) : (
                    <span>{propertyTitle}</span>
                  )}
                </h3>

                <p className="flex items-center gap-1.5 text-xs text-secondary">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{propertyLocation}</span>
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-primary">
                  <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {formatAppointmentDateTime(appointment.appointmentDate)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-secondary">
                  <Hash className="h-3 w-3" aria-hidden="true" />
                  <code className="font-mono">{appointment._id}</code>
                </span>
              </div>
            </div>

            {/* Visitor & Contact Context */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-border/80 bg-background/60 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                <User className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                <span>{appointment.visitorName}</span>
              </span>

              {showGuestBadge && <Badge variant="neutral">Guest</Badge>}

              {context === "incoming" && (
                <>
                  <span className="inline-flex items-center gap-1 text-secondary">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-all">{appointment.visitorEmail}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-secondary">
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{appointment.visitorPhone}</span>
                  </span>
                </>
              )}
            </div>

            {/* Optional Message / Cancellation Reason */}
            {appointment.message && (
              <p className="line-clamp-2 flex items-start gap-1.5 text-xs text-secondary">
                <MessageSquare
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary"
                  aria-hidden="true"
                />
                <span>{appointment.message}</span>
              </p>
            )}

            {appointment.status === "cancelled" &&
              appointment.cancellationReason && (
                <p className="rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs text-red-950">
                  <span className="font-semibold">Cancellation reason:</span>{" "}
                  {appointment.cancellationReason}
                </p>
              )}

            {permissions.statusHint && (
              <p className="flex items-start gap-1.5 text-xs text-secondary">
                <Info
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>{permissions.statusHint}</span>
              </p>
            )}
          </div>

          {/* Card Footer Actions */}
          <div className="mt-4 border-t border-border pt-3.5">
            <AppointmentActions
              appointment={appointment}
              context={context}
              currentUserId={currentUserId}
              onViewDetails={onViewDetails}
              onConfirm={onConfirm}
              onComplete={onComplete}
              onReschedule={onReschedule}
              onCancel={onCancel}
              isMutatingThisAppointment={isMutatingThisAppointment}
              disableAllMutations={disableAllMutations}
            />
          </div>
        </div>
      </div>
    </article>
  );
};
