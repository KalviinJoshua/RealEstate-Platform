import type { BadgeVariant } from "../components/common/index.ts";
import type {
  Appointment,
  AppointmentPropertySummary,
  AppointmentStatus,
} from "../types/appointment.ts";

export type AppointmentManagementContext = "requested" | "incoming";

export interface AppointmentStatusMeta {
  label: string;
  badgeVariant: BadgeVariant;
}

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  AppointmentStatusMeta
> = {
  pending: {
    label: "Pending",
    badgeVariant: "warning",
  },
  confirmed: {
    label: "Confirmed",
    badgeVariant: "primary",
  },
  cancelled: {
    label: "Cancelled",
    badgeVariant: "error",
  },
  completed: {
    label: "Completed",
    badgeVariant: "success",
  },
};

export const formatAppointmentStatusLabel = (
  status: AppointmentStatus
): string => {
  return APPOINTMENT_STATUS_META[status]?.label ?? "Unknown";
};

export const getAppointmentPropertySummary = (
  appointment: Appointment
): AppointmentPropertySummary | null => {
  if (
    appointment.property &&
    typeof appointment.property === "object" &&
    "_id" in appointment.property
  ) {
    return appointment.property;
  }
  return null;
};

/**
 * Guest status is established only when the backend response omits `user`.
 */
export const isGuestAppointment = (appointment: Appointment): boolean => {
  return appointment.user === undefined;
};

export const getAppointmentRequesterId = (
  appointment: Appointment
): string | null => {
  if (typeof appointment.user === "string") {
    const trimmed = appointment.user.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (
    appointment.user &&
    typeof appointment.user === "object" &&
    "_id" in appointment.user &&
    typeof appointment.user._id === "string"
  ) {
    const trimmed = appointment.user._id.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
};

export interface AppointmentActionPermissions {
  canConfirm: boolean;
  canCancel: boolean;
  canReschedule: boolean;
  canComplete: boolean;
  hasPropertyRecord: boolean;
  isPropertyAvailable: boolean;
  isPastScheduledTime: boolean;
  statusHint?: string;
}

export const getAppointmentActionPermissions = (
  appointment: Appointment,
  context: AppointmentManagementContext,
  currentUserId: string | null | undefined,
  referenceNowMs = Date.now()
): AppointmentActionPermissions => {
  const property = getAppointmentPropertySummary(appointment);
  const hasPropertyRecord = property !== null;
  const isPropertyAvailable = property?.status === "available";

  const scheduledMs = new Date(appointment.appointmentDate).getTime();
  const hasValidDate = Number.isFinite(scheduledMs);
  const isFutureScheduledTime = hasValidDate && scheduledMs > referenceNowMs;
  const isPastScheduledTime = hasValidDate && scheduledMs <= referenceNowMs;

  const isActive =
    appointment.status === "pending" || appointment.status === "confirmed";

  if (!currentUserId) {
    return {
      canConfirm: false,
      canCancel: false,
      canReschedule: false,
      canComplete: false,
      hasPropertyRecord,
      isPropertyAvailable,
      isPastScheduledTime,
    };
  }

  if (!hasPropertyRecord) {
    return {
      canConfirm: false,
      canCancel: false,
      canReschedule: false,
      canComplete: false,
      hasPropertyRecord: false,
      isPropertyAvailable: false,
      isPastScheduledTime,
      statusHint:
        "Associated property record is unavailable; actions cannot be performed.",
    };
  }

  if (context === "requested") {
    const requesterId = getAppointmentRequesterId(appointment);
    const isVerifiedRequester =
      requesterId !== null && requesterId === currentUserId;

    if (!isVerifiedRequester) {
      return {
        canConfirm: false,
        canCancel: false,
        canReschedule: false,
        canComplete: false,
        hasPropertyRecord,
        isPropertyAvailable,
        isPastScheduledTime,
      };
    }

    let statusHint: string | undefined;
    if (isActive && !isPropertyAvailable) {
      statusHint =
        "This property is no longer listed as available, so rescheduling is disabled.";
    } else if (appointment.status === "pending" && isPastScheduledTime) {
      statusHint =
        "The scheduled time has passed while pending. You may reschedule to a future slot or cancel.";
    }

    return {
      canConfirm: false,
      canCancel: isActive,
      canReschedule: isActive && isPropertyAvailable,
      canComplete: false,
      hasPropertyRecord,
      isPropertyAvailable,
      isPastScheduledTime,
      statusHint,
    };
  }

  // Incoming context: appointments returned by GET /api/appointments/incoming
  // are already restricted by the backend to properties owned by currentUserId.
  const canConfirm =
    appointment.status === "pending" &&
    isPropertyAvailable &&
    isFutureScheduledTime;

  const canComplete =
    appointment.status === "confirmed" && isPastScheduledTime;

  const canCancel = isActive;
  const canReschedule = isActive && isPropertyAvailable;

  let statusHint: string | undefined;
  if (appointment.status === "pending" && !isPropertyAvailable) {
    statusHint =
      "This property is not currently available, so confirmation and rescheduling are disabled.";
  } else if (appointment.status === "pending" && isPastScheduledTime) {
    statusHint =
      "Scheduled viewing time has passed without confirmation. Reschedule or cancel this request.";
  } else if (appointment.status === "confirmed" && !isPastScheduledTime) {
    statusHint =
      "Completion becomes available once the scheduled viewing time arrives.";
  }

  return {
    canConfirm,
    canCancel,
    canReschedule,
    canComplete,
    hasPropertyRecord,
    isPropertyAvailable,
    isPastScheduledTime,
    statusHint,
  };
};
