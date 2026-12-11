import { normalizeApiError } from "../services/api.ts";
import { PHONE_REGEX, validateEmail } from "./authValidation.ts";

export const MIN_VISITOR_NAME_LENGTH = 2;
export const MAX_VISITOR_NAME_LENGTH = 100;
export const MAX_APPOINTMENT_MESSAGE_LENGTH = 1000;
export const MIN_CANCELLATION_REASON_LENGTH = 1;
export const MAX_CANCELLATION_REASON_LENGTH = 500;
export const MAX_BOOKING_ADVANCE_DAYS = 90;
const MAX_BOOKING_ADVANCE_MS = MAX_BOOKING_ADVANCE_DAYS * 24 * 60 * 60 * 1000;

const LOCAL_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_TIME_REGEX = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

const padTwoDigits = (value: number): string => String(value).padStart(2, "0");

export const formatLocalDateInputValue = (date: Date): string => {
  return `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`;
};

export const formatLocalTimeInputValue = (date: Date): string => {
  return `${padTwoDigits(date.getHours())}:${padTwoDigits(date.getMinutes())}`;
};

export const getBookingDateBounds = (
  referenceDate = new Date()
): { minDate: string; maxDate: string } => {
  const minDate = formatLocalDateInputValue(referenceDate);
  const maxDateObj = new Date(
    referenceDate.getTime() + MAX_BOOKING_ADVANCE_MS
  );
  const maxDate = formatLocalDateInputValue(maxDateObj);
  return { minDate, maxDate };
};

export const getLocalTimezoneDisplay = (): string => {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZoneName: "short",
    }).formatToParts(new Date());
    const shortName = parts.find((part) => part.type === "timeZoneName")?.value;

    if (timeZone && shortName && timeZone !== shortName) {
      return `${timeZone} (${shortName})`;
    }
    return timeZone || shortName || "Browser local time";
  } catch {
    return "Browser local time";
  }
};

export const formatAppointmentDateTime = (
  isoOrDate: string | Date
): string => {
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

export const validateVisitorName = (name: string): string | undefined => {
  const trimmed = name.trim();
  if (trimmed.length < MIN_VISITOR_NAME_LENGTH) {
    return `Full name is required and must be at least ${MIN_VISITOR_NAME_LENGTH} characters.`;
  }
  if (trimmed.length > MAX_VISITOR_NAME_LENGTH) {
    return `Full name must not exceed ${MAX_VISITOR_NAME_LENGTH} characters.`;
  }
  return undefined;
};

export const validateVisitorEmail = (email: string): string | undefined => {
  return validateEmail(email);
};

export const validateVisitorPhone = (phone: string): string | undefined => {
  const trimmed = phone.trim();
  if (trimmed.length === 0) {
    return "Phone number is required.";
  }

  const digitCount = trimmed.replace(/\D/g, "").length;
  if (!PHONE_REGEX.test(trimmed) || digitCount < 7) {
    return "Enter a valid phone number (7 to 20 characters, at least 7 digits).";
  }

  return undefined;
};

export const validateAppointmentMessage = (
  message: string
): string | undefined => {
  const trimmed = message.trim();
  if (trimmed.length > MAX_APPOINTMENT_MESSAGE_LENGTH) {
    return `Message must not exceed ${MAX_APPOINTMENT_MESSAGE_LENGTH} characters.`;
  }
  return undefined;
};

export const validateCancellationReason = (
  reason: string
): string | undefined => {
  const trimmed = reason.trim();
  if (trimmed.length < MIN_CANCELLATION_REASON_LENGTH) {
    return "Please provide a reason for cancelling this appointment.";
  }
  if (trimmed.length > MAX_CANCELLATION_REASON_LENGTH) {
    return `Cancellation reason must not exceed ${MAX_CANCELLATION_REASON_LENGTH} characters.`;
  }
  return undefined;
};

export const validateRescheduleDateTime = (
  dateStr: string,
  timeStr: string,
  currentAppointmentDateIso: string
): AppointmentDateTimeValidationResult => {
  const baseResult = parseAndValidateAppointmentDateTime(dateStr, timeStr);
  if (!baseResult.valid) {
    return baseResult;
  }

  const currentMs = new Date(currentAppointmentDateIso).getTime();
  const nextMs = baseResult.localDate.getTime();
  if (Number.isFinite(currentMs) && nextMs === currentMs) {
    return {
      valid: false,
      timeError:
        "Please choose a new date or time that differs from the current appointment.",
    };
  }

  return baseResult;
};

export type AppointmentDateTimeValidationResult =
  | {
      valid: true;
      isoUtc: string;
      localDate: Date;
    }
  | {
      valid: false;
      dateError?: string;
      timeError?: string;
    };

export const parseAndValidateAppointmentDateTime = (
  dateStr: string,
  timeStr: string
): AppointmentDateTimeValidationResult => {
  const trimmedDate = dateStr.trim();
  const trimmedTime = timeStr.trim();

  if (!trimmedDate) {
    return {
      valid: false,
      dateError: "Please select an appointment date.",
      timeError: !trimmedTime ? "Please select an appointment time." : undefined,
    };
  }

  if (!trimmedTime) {
    return {
      valid: false,
      timeError: "Please select an appointment time.",
    };
  }

  const dateMatch = LOCAL_DATE_REGEX.exec(trimmedDate);
  if (!dateMatch) {
    return {
      valid: false,
      dateError: "Enter a valid date in YYYY-MM-DD format.",
    };
  }

  const timeMatch = LOCAL_TIME_REGEX.exec(trimmedTime);
  if (!timeMatch) {
    return {
      valid: false,
      timeError: "Enter a valid time in HH:MM format.",
    };
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = timeMatch[3] ? Number(timeMatch[3]) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      valid: false,
      dateError: "Please select a valid calendar date.",
    };
  }

  if (hour > 23 || minute > 59 || second > 59) {
    return {
      valid: false,
      timeError: "Please select a valid time of day.",
    };
  }

  const localDate = new Date(year, month - 1, day, hour, minute, second, 0);

  // Reject calendar rollovers (e.g. Feb 30) and non-existent DST transition local times.
  if (
    Number.isNaN(localDate.getTime()) ||
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return {
      valid: false,
      dateError: "The selected date is not a valid calendar date.",
    };
  }

  if (localDate.getHours() !== hour || localDate.getMinutes() !== minute) {
    return {
      valid: false,
      timeError:
        "The selected time is invalid in your local timezone due to a clock transition.",
    };
  }

  const timestampMs = localDate.getTime();
  const nowMs = Date.now();

  if (timestampMs <= nowMs) {
    const todayStr = formatLocalDateInputValue(new Date(nowMs));
    if (trimmedDate < todayStr) {
      return {
        valid: false,
        dateError: "Appointment date must be today or in the future.",
      };
    }
    return {
      valid: false,
      timeError: "Please choose a time in the future.",
    };
  }

  if (timestampMs > nowMs + MAX_BOOKING_ADVANCE_MS) {
    return {
      valid: false,
      dateError: `Appointments can only be booked up to ${MAX_BOOKING_ADVANCE_DAYS} days in advance.`,
    };
  }

  return {
    valid: true,
    isoUtc: localDate.toISOString(),
    localDate,
  };
};

export interface ParsedAppointmentApiError {
  formError: string;
  isSessionExpired: boolean;
  isOwnershipConflict: boolean;
  isPropertyUnavailable: boolean;
}

export const parseAppointmentApiError = (
  error: unknown,
  options: { isAuthenticated: boolean }
): ParsedAppointmentApiError => {
  const normalized = normalizeApiError(error);

  if (normalized.isTimeout) {
    return {
      formError: options.isAuthenticated
        ? "The request timed out, so your booking status is uncertain. Please check My Appointments before submitting again."
        : "The request timed out, so your booking status is uncertain. Retrying immediately may produce a duplicate-booking notice if your request already succeeded.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.isNetworkError) {
    return {
      formError:
        "Unable to reach the server. Please check your internet connection and try again.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.status === 401) {
    return {
      formError:
        "Your sign-in session has expired. Please sign in again before submitting your appointment request.",
      isSessionExpired: true,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.status === 403) {
    return {
      formError:
        normalized.message ||
        "You are not authorized to book a viewing for this property.",
      isSessionExpired: false,
      isOwnershipConflict: true,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.status === 404) {
    return {
      formError:
        "This property is no longer available or could not be found.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: true,
    };
  }

  if (normalized.status === 409) {
    return {
      formError:
        normalized.message ||
        "An active appointment request already exists for this property, email, and date/time.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.status === 429) {
    return {
      formError:
        normalized.message ||
        "Too many appointment requests were submitted recently. Please wait a few minutes and try again.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  if (normalized.status >= 500) {
    return {
      formError:
        "Our servers encountered an error while processing your request. Please try again shortly.",
      isSessionExpired: false,
      isOwnershipConflict: false,
      isPropertyUnavailable: false,
    };
  }

  return {
    formError:
      normalized.message ||
      "Unable to submit your viewing request. Please check your details and try again.",
    isSessionExpired: false,
    isOwnershipConflict: false,
    isPropertyUnavailable: false,
  };
};

export interface ParsedAppointmentMutationError {
  message: string;
  status: number;
  isTimeout: boolean;
  isNetworkError: boolean;
  isUnauthorized: boolean;
  isForbidden: boolean;
  isNotFound: boolean;
  isConflict: boolean;
}

export const parseAppointmentMutationError = (
  error: unknown,
  options: { fallback: string; timeoutMessage?: string }
): ParsedAppointmentMutationError => {
  const normalized = normalizeApiError(error);

  if (normalized.isTimeout) {
    return {
      message:
        options.timeoutMessage ??
        "The request timed out, so whether your update was saved is uncertain. Refreshing the latest appointment status before retrying.",
      status: normalized.status,
      isTimeout: true,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
    };
  }

  if (normalized.isNetworkError) {
    return {
      message:
        "Unable to reach the server, so the update status is uncertain. Please check your connection and refresh the appointment state before retrying.",
      status: normalized.status,
      isTimeout: false,
      isNetworkError: true,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
    };
  }

  if (normalized.status === 401) {
    return {
      message: "Your sign-in session has expired. Please sign in again.",
      status: 401,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: true,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
    };
  }

  if (normalized.status === 403) {
    return {
      message:
        normalized.message ||
        "You do not have permission to perform this action on this appointment.",
      status: 403,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: true,
      isNotFound: false,
      isConflict: false,
    };
  }

  if (normalized.status === 404) {
    return {
      message:
        normalized.message ||
        "This appointment or its associated property could not be found.",
      status: 404,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: true,
      isConflict: false,
    };
  }

  if (normalized.status === 409) {
    return {
      message:
        normalized.message ||
        "This appointment was updated concurrently or conflicts with another active booking. Refreshing the latest status.",
      status: 409,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: true,
    };
  }

  if (normalized.status === 429) {
    return {
      message:
        normalized.message ||
        "Too many appointment updates were submitted recently. Please wait a few minutes and try again.",
      status: 429,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
    };
  }

  if (normalized.status >= 500) {
    return {
      message:
        "Our servers encountered an error while updating the appointment. Please try again shortly.",
      status: normalized.status,
      isTimeout: false,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
    };
  }

  return {
    message: normalized.message || options.fallback,
    status: normalized.status,
    isTimeout: false,
    isNetworkError: false,
    isUnauthorized: false,
    isForbidden: false,
    isNotFound: false,
    isConflict: false,
  };
};

export const getSafeAppointmentApiErrorMessage = (
  error: unknown,
  fallback = "Unable to load appointments right now. Please try again."
): string => {
  const normalized = normalizeApiError(error);
  if (normalized.isTimeout) {
    return "The request timed out while loading appointments. Please try again.";
  }
  if (normalized.isNetworkError) {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (normalized.status === 401) {
    return "Your sign-in session has expired. Please sign in again.";
  }
  if (normalized.status === 403) {
    return (
      normalized.message ||
      "You do not have permission to view this appointment."
    );
  }
  if (normalized.status === 404) {
    return (
      normalized.message || "The requested appointment could not be found."
    );
  }
  if (normalized.status === 429) {
    return (
      normalized.message ||
      "Too many requests were sent recently. Please wait a moment and try again."
    );
  }
  if (normalized.status >= 500) {
    return "Our servers encountered an issue loading appointments. Please try again shortly.";
  }
  return normalized.message || fallback;
};
