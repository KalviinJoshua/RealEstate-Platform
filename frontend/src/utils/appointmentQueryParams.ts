import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
  type IncomingAppointmentsFilters,
  type MyAppointmentsFilters,
} from "../types/appointment.ts";
import { isValidMongoObjectId } from "./propertyFormat.ts";

export const DEFAULT_APPOINTMENT_PAGE = 1;
export const DEFAULT_APPOINTMENT_LIMIT = 12;
export const MAX_APPOINTMENT_LIMIT = 50;
export const MAX_APPOINTMENT_PAGE = 1000;
export const MAX_APPOINTMENT_SKIP = 10000;

const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const INTEGER_STRING_REGEX = /^\d+$/;

const parseCalendarDateParts = (
  rawValue: string | null | undefined
): { year: number; month: number; day: number; formatted: string } | null => {
  if (typeof rawValue !== "string") {
    return null;
  }

  const trimmed = rawValue.trim();
  const match = CALENDAR_DATE_REGEX.exec(trimmed);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, formatted: trimmed };
};

export const parseValidCalendarDateString = (
  rawValue: string | null | undefined
): string | undefined => {
  return parseCalendarDateParts(rawValue)?.formatted;
};

/**
 * Converts a local YYYY-MM-DD calendar date to an explicit UTC ISO timestamp
 * representing the start of that day in the browser's local timezone.
 */
export const localDateToStartIso = (dateStr: string): string | undefined => {
  const parts = parseCalendarDateParts(dateStr);
  if (!parts) {
    return undefined;
  }

  const localStart = new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    0,
    0,
    0,
    0
  );
  if (Number.isNaN(localStart.getTime())) {
    return undefined;
  }
  return localStart.toISOString();
};

/**
 * Converts a local YYYY-MM-DD calendar date to an explicit UTC ISO timestamp
 * representing the end of that day in the browser's local timezone.
 */
export const localDateToEndIso = (dateStr: string): string | undefined => {
  const parts = parseCalendarDateParts(dateStr);
  if (!parts) {
    return undefined;
  }

  const localEnd = new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    23,
    59,
    59,
    999
  );
  if (Number.isNaN(localEnd.getTime())) {
    return undefined;
  }
  return localEnd.toISOString();
};

export const validateAppointmentDateRange = (
  fromDate: string,
  toDate: string
): string | undefined => {
  const trimmedFrom = fromDate.trim();
  const trimmedTo = toDate.trim();

  if (trimmedFrom && !parseCalendarDateParts(trimmedFrom)) {
    return "From date must be a valid calendar date.";
  }

  if (trimmedTo && !parseCalendarDateParts(trimmedTo)) {
    return "To date must be a valid calendar date.";
  }

  if (trimmedFrom && trimmedTo && trimmedFrom > trimmedTo) {
    return "From date cannot be later than To date.";
  }

  return undefined;
};

const parseSanitizedEnum = <T extends readonly string[]>(
  rawValue: string | null,
  allowed: T
): T[number] | undefined => {
  if (rawValue === null) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  return allowed.includes(trimmed) ? (trimmed as T[number]) : undefined;
};

const parsePositiveInteger = (
  rawValue: string | null,
  min: number,
  max: number
): number | undefined => {
  if (rawValue === null) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  if (!INTEGER_STRING_REGEX.test(trimmed)) {
    return undefined;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return undefined;
  }
  return parsed;
};

const parseSharedAppointmentFilters = (
  searchParams: URLSearchParams
): MyAppointmentsFilters => {
  const status = parseSanitizedEnum(
    searchParams.get("status"),
    APPOINTMENT_STATUSES
  ) as AppointmentStatus | undefined;

  const fromDate = parseValidCalendarDateString(searchParams.get("fromDate"));
  let toDate = parseValidCalendarDateString(searchParams.get("toDate"));

  if (fromDate && toDate && fromDate > toDate) {
    toDate = undefined;
  }

  const limit =
    parsePositiveInteger(
      searchParams.get("limit"),
      1,
      MAX_APPOINTMENT_LIMIT
    ) ?? DEFAULT_APPOINTMENT_LIMIT;

  let page =
    parsePositiveInteger(
      searchParams.get("page"),
      1,
      MAX_APPOINTMENT_PAGE
    ) ?? DEFAULT_APPOINTMENT_PAGE;

  if ((page - 1) * limit > MAX_APPOINTMENT_SKIP) {
    page = DEFAULT_APPOINTMENT_PAGE;
  }

  return {
    ...(status ? { status } : {}),
    ...(fromDate ? { fromDate } : {}),
    ...(toDate ? { toDate } : {}),
    page,
    limit,
  };
};

export const parseMyAppointmentsFiltersFromSearchParams = (
  searchParams: URLSearchParams
): MyAppointmentsFilters => {
  return parseSharedAppointmentFilters(searchParams);
};

export const parseIncomingAppointmentsFiltersFromSearchParams = (
  searchParams: URLSearchParams
): IncomingAppointmentsFilters => {
  const base = parseSharedAppointmentFilters(searchParams);
  const rawPropertyId = searchParams.get("propertyId");
  const propertyId = isValidMongoObjectId(rawPropertyId)
    ? rawPropertyId.trim()
    : undefined;

  return {
    ...base,
    ...(propertyId ? { propertyId } : {}),
  };
};

export const buildSearchParamsFromMyAppointmentFilters = (
  filters: MyAppointmentsFilters
): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.status) params.set("status", filters.status);
  if (filters.fromDate) params.set("fromDate", filters.fromDate);
  if (filters.toDate) params.set("toDate", filters.toDate);
  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.limit && filters.limit !== DEFAULT_APPOINTMENT_LIMIT) {
    params.set("limit", String(filters.limit));
  }

  return params;
};

export const buildSearchParamsFromIncomingAppointmentFilters = (
  filters: IncomingAppointmentsFilters
): URLSearchParams => {
  const params = buildSearchParamsFromMyAppointmentFilters(filters);

  if (filters.propertyId && isValidMongoObjectId(filters.propertyId)) {
    params.set("propertyId", filters.propertyId.trim());
  }

  return params;
};

export const toApiMyAppointmentsFilters = (
  filters: MyAppointmentsFilters
): MyAppointmentsFilters => {
  const fromIso = filters.fromDate
    ? localDateToStartIso(filters.fromDate)
    : undefined;
  const toIso = filters.toDate ? localDateToEndIso(filters.toDate) : undefined;

  return {
    ...(filters.status ? { status: filters.status } : {}),
    ...(fromIso ? { fromDate: fromIso } : {}),
    ...(toIso ? { toDate: toIso } : {}),
    page: filters.page ?? DEFAULT_APPOINTMENT_PAGE,
    limit: filters.limit ?? DEFAULT_APPOINTMENT_LIMIT,
  };
};

export const toApiIncomingAppointmentsFilters = (
  filters: IncomingAppointmentsFilters
): IncomingAppointmentsFilters => {
  const base = toApiMyAppointmentsFilters(filters);
  const propertyId = isValidMongoObjectId(filters.propertyId)
    ? filters.propertyId.trim()
    : undefined;

  return {
    ...base,
    ...(propertyId ? { propertyId } : {}),
  };
};
