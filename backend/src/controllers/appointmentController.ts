import type { RequestHandler } from "express";
import mongoose, { type SortOrder } from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  APPOINTMENT_STATUSES,
  Appointment,
  type AppointmentStatus,
} from "../models/Appointment.js";
import { Property } from "../models/Property.js";
import { User } from "../models/User.js";
import {
  notifyAppointmentCancelled,
  notifyAppointmentCompleted,
  notifyAppointmentConfirmed,
  notifyAppointmentRequested,
  notifyAppointmentRescheduled,
} from "../services/appointmentNotificationService.js";
import {
  type PaginationParams,
  parsePaginationParams,
} from "../utils/propertyQuery.js";
import {
  EMAIL_REGEX,
  isPlainObject,
  isValidObjectId,
  PHONE_REGEX,
} from "../utils/validators.js";

const MAX_BOOKING_ADVANCE_DAYS = 90;
const MAX_BOOKING_ADVANCE_MS = MAX_BOOKING_ADVANCE_DAYS * 24 * 60 * 60 * 1000;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_CANCELLATION_REASON_LENGTH = 500;
const ACTIVE_APPOINTMENT_STATUSES = ["pending", "confirmed"] as const;

const SAFE_PROPERTY_PUBLIC_SELECT =
  "title location propertyType listingType price images status";
const SAFE_PROPERTY_WITH_OWNER_SELECT =
  "title location propertyType listingType price images status owner";

// Require explicit date-time with timezone (`Z` or `±HH:MM`) to avoid ambiguous local timestamps.
const ISO_8601_WITH_TZ_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i;
const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const ALLOWED_CREATE_FIELDS = new Set([
  "propertyId",
  "visitorName",
  "visitorEmail",
  "visitorPhone",
  "appointmentDate",
  "message",
]);

const ALLOWED_STATUS_UPDATE_FIELDS = new Set(["status", "cancellationReason"]);
const ALLOWED_CANCEL_FIELDS = new Set(["cancellationReason"]);
const ALLOWED_RESCHEDULE_FIELDS = new Set(["appointmentDate"]);

const FORBIDDEN_CLIENT_FIELDS = new Set([
  "user",
  "userId",
  "owner",
  "ownerId",
  "property",
  "status",
  "cancellationReason",
  "_id",
  "id",
  "__v",
  "createdAt",
  "updatedAt",
]);

const ALLOWED_MY_APPOINTMENTS_QUERY_KEYS = new Set([
  "status",
  "fromDate",
  "toDate",
  "page",
  "limit",
]);

const ALLOWED_INCOMING_QUERY_KEYS = new Set([
  "status",
  "propertyId",
  "fromDate",
  "toDate",
  "page",
  "limit",
]);

const ALLOWED_STATUS_TRANSITIONS: Record<
  AppointmentStatus,
  readonly AppointmentStatus[]
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["cancelled", "completed"],
  cancelled: [],
  completed: [],
};

interface AppointmentStatsSummary {
  total: number;
  pending: number;
  confirmed: number;
  cancelled: number;
  completed: number;
  upcoming: number;
}

const EMPTY_APPOINTMENT_STATS: AppointmentStatsSummary = {
  total: 0,
  pending: 0,
  confirmed: 0,
  cancelled: 0,
  completed: 0,
  upcoming: 0,
};

const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  );
};

const assertAllowedCreateBodyKeys = (body: Record<string, unknown>): void => {
  for (const key of Object.keys(body)) {
    if (FORBIDDEN_CLIENT_FIELDS.has(key)) {
      throw new AppError(
        `Field '${key}' cannot be supplied by the client`,
        400
      );
    }

    if (key.startsWith("$") || !ALLOWED_CREATE_FIELDS.has(key)) {
      throw new AppError(`Field '${key}' is not permitted`, 400);
    }
  }
};

const assertAllowedBodyKeys = (
  body: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>
): void => {
  for (const key of Object.keys(body)) {
    if (key.startsWith("$") || !allowedKeys.has(key)) {
      throw new AppError(`Field '${key}' is not permitted`, 400);
    }
  }
};

const assertAllowedQueryKeys = (
  rawQuery: unknown,
  allowedKeys: ReadonlySet<string>
): Record<string, unknown> => {
  if (!isPlainObject(rawQuery)) {
    throw new AppError("Query parameters must be a plain object", 400);
  }

  for (const key of Object.keys(rawQuery)) {
    if (key === "owner" || key === "ownerId") {
      throw new AppError(`Query parameter '${key}' is not permitted`, 400);
    }

    if (
      key.startsWith("$") ||
      key.includes(".") ||
      key.includes("[") ||
      key.includes("]") ||
      !allowedKeys.has(key)
    ) {
      throw new AppError(`Unsupported query parameter: '${key}'`, 400);
    }
  }

  return rawQuery;
};

const validateVisitorName = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError("Visitor name must be a string", 400);
  }

  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    throw new AppError(
      "Visitor name must be between 2 and 100 characters",
      400
    );
  }

  return trimmed;
};

const validateVisitorEmail = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError("Please provide a valid visitor email address", 400);
  }

  const normalized = value.trim().toLowerCase();
  if (
    !normalized ||
    normalized.length > 254 ||
    !EMAIL_REGEX.test(normalized)
  ) {
    throw new AppError("Please provide a valid visitor email address", 400);
  }

  return normalized;
};

const validateVisitorPhone = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError("Visitor phone number must be a string", 400);
  }

  const trimmed = value.trim();
  const digitCount = trimmed.replace(/\D/g, "").length;
  if (!PHONE_REGEX.test(trimmed) || digitCount < 7) {
    throw new AppError("Please provide a valid visitor phone number", 400);
  }

  return trimmed;
};

const validateOptionalMessage = (value: unknown): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new AppError("Message must be a string", 400);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new AppError(
      `Message must not exceed ${MAX_MESSAGE_LENGTH} characters`,
      400
    );
  }

  return trimmed;
};

const validateCalendarDateParts = (
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0
): void => {
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new AppError("Date contains out-of-range components", 400);
  }

  // Verify calendar validity explicitly so invalid dates like Feb 30 never roll over.
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    throw new AppError("Date is not a valid calendar date", 400);
  }
};

const parseAppointmentDate = (value: unknown): Date => {
  if (typeof value !== "string") {
    throw new AppError(
      "Appointment date must be an ISO 8601 date-time string with timezone",
      400
    );
  }

  const trimmed = value.trim();
  const match = ISO_8601_WITH_TZ_REGEX.exec(trimmed);
  if (!match) {
    throw new AppError(
      "Appointment date must be a valid ISO 8601 date-time with timezone (e.g., 2027-01-15T10:00:00+05:30 or Z)",
      400
    );
  }

  validateCalendarDateParts(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6])
  );

  const parsedDate = new Date(trimmed);
  const timestampMs = parsedDate.getTime();
  if (Number.isNaN(timestampMs)) {
    throw new AppError("Appointment date is invalid", 400);
  }

  const nowMs = Date.now();
  if (timestampMs <= nowMs) {
    throw new AppError("Appointment date and time must be in the future", 400);
  }

  if (timestampMs > nowMs + MAX_BOOKING_ADVANCE_MS) {
    throw new AppError(
      `Appointment date and time cannot be more than ${MAX_BOOKING_ADVANCE_DAYS} days in advance`,
      400
    );
  }

  return parsedDate;
};

const parseFilterDateParam = (
  rawValue: unknown,
  paramName: string,
  endOfDayIfDateOnly: boolean
): Date | undefined => {
  if (rawValue === undefined) {
    return undefined;
  }

  if (typeof rawValue !== "string") {
    throw new AppError(
      `Invalid filter parameter '${paramName}': expected a date string`,
      400
    );
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    throw new AppError(
      `Invalid filter parameter '${paramName}': cannot be empty`,
      400
    );
  }

  const dateOnlyMatch = ISO_DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    validateCalendarDateParts(year, month, day);

    return endOfDayIfDateOnly
      ? new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
      : new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  }

  const dateTimeMatch = ISO_8601_WITH_TZ_REGEX.exec(trimmed);
  if (!dateTimeMatch) {
    throw new AppError(
      `Invalid filter parameter '${paramName}': must be YYYY-MM-DD or ISO 8601 date-time with timezone`,
      400
    );
  }

  validateCalendarDateParts(
    Number(dateTimeMatch[1]),
    Number(dateTimeMatch[2]),
    Number(dateTimeMatch[3]),
    Number(dateTimeMatch[4]),
    Number(dateTimeMatch[5]),
    Number(dateTimeMatch[6])
  );

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid filter parameter '${paramName}'`, 400);
  }

  return parsed;
};

interface ParsedAppointmentListQuery {
  status?: AppointmentStatus;
  propertyId?: string;
  dateFilter?: Record<string, Date>;
  pagination: PaginationParams;
}

const parseAppointmentListQuery = (
  rawQuery: unknown,
  options: { allowPropertyId: boolean }
): ParsedAppointmentListQuery => {
  const allowedKeys = options.allowPropertyId
    ? ALLOWED_INCOMING_QUERY_KEYS
    : ALLOWED_MY_APPOINTMENTS_QUERY_KEYS;
  const query = assertAllowedQueryKeys(rawQuery, allowedKeys);

  let status: AppointmentStatus | undefined;
  if (query.status !== undefined) {
    if (
      typeof query.status !== "string" ||
      !APPOINTMENT_STATUSES.includes(query.status as AppointmentStatus)
    ) {
      throw new AppError(
        `Invalid appointment status: must be one of ${APPOINTMENT_STATUSES.join(", ")}`,
        400
      );
    }
    status = query.status as AppointmentStatus;
  }

  let propertyId: string | undefined;
  if (options.allowPropertyId && query.propertyId !== undefined) {
    if (!isValidObjectId(query.propertyId)) {
      throw new AppError("Invalid propertyId filter parameter", 400);
    }
    propertyId = query.propertyId;
  }

  const fromDate = parseFilterDateParam(query.fromDate, "fromDate", false);
  const toDate = parseFilterDateParam(query.toDate, "toDate", true);

  if (
    fromDate !== undefined &&
    toDate !== undefined &&
    fromDate.getTime() > toDate.getTime()
  ) {
    throw new AppError("fromDate cannot be after toDate", 400);
  }

  const dateFilter =
    fromDate !== undefined || toDate !== undefined
      ? {
          ...(fromDate !== undefined ? { $gte: fromDate } : {}),
          ...(toDate !== undefined ? { $lte: toDate } : {}),
        }
      : undefined;

  const pagination = parsePaginationParams(query);

  return {
    status,
    propertyId,
    dateFilter,
    pagination,
  };
};

const fetchPaginatedAppointments = async (
  filter: Record<string, unknown>,
  sort: Record<string, SortOrder>,
  { page, limit, skip }: PaginationParams
) => {
  const [totalRecords, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
      .lean(),
  ]);

  const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);

  return {
    appointments,
    pagination: {
      totalRecords,
      totalPages,
      currentPage: page,
      pageSize: limit,
    },
  };
};

const validateCancellationReason = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError("Cancellation reason is required and must be a string", 400);
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new AppError("Cancellation reason cannot be empty", 400);
  }

  if (trimmed.length > MAX_CANCELLATION_REASON_LENGTH) {
    throw new AppError(
      `Cancellation reason must not exceed ${MAX_CANCELLATION_REASON_LENGTH} characters`,
      400
    );
  }

  return trimmed;
};

const loadAppointmentAndPropertyForMutation = async (appointmentId: string) => {
  const appointment = await Appointment.findById(appointmentId).lean();
  if (!appointment) {
    throw new AppError("Appointment not found", 404);
  }

  const property = await Property.findById(appointment.property)
    .select("_id owner status")
    .lean();
  if (!property) {
    throw new AppError("Associated property not found", 404);
  }

  return { appointment, property };
};

const executeAppointmentCancellation = async (
  appointmentId: string,
  expectedStatus: AppointmentStatus,
  cancellationReason: string
) => {
  if (expectedStatus !== "pending" && expectedStatus !== "confirmed") {
    throw new AppError(
      `Cannot cancel an appointment with status '${expectedStatus}'`,
      400
    );
  }

  const updatedAppointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      status: expectedStatus,
    },
    {
      $set: {
        status: "cancelled",
        cancellationReason,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  )
    .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
    .lean();

  if (!updatedAppointment) {
    throw new AppError(
      "Appointment status was modified concurrently. Please refresh and try again.",
      409
    );
  }

  void notifyAppointmentCancelled({
    appointmentId: updatedAppointment._id.toString(),
    propertyId: extractId(updatedAppointment.property) ?? "",
    visitorName: updatedAppointment.visitorName,
    visitorEmail: updatedAppointment.visitorEmail,
    appointmentDate: updatedAppointment.appointmentDate,
    cancellationReason,
  });

  return updatedAppointment;
};

const aggregateAppointmentStats = async (
  matchFilter: Record<string, unknown>,
  now: Date
): Promise<AppointmentStatsSummary> => {
  const [stats] = await Appointment.aggregate<AppointmentStatsSummary>([
    { $match: matchFilter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: {
          $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
        },
        confirmed: {
          $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] },
        },
        cancelled: {
          $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
        },
        upcoming: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ["$status", ["pending", "confirmed"]] },
                  { $gt: ["$appointmentDate", now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        total: 1,
        pending: 1,
        confirmed: 1,
        cancelled: 1,
        completed: 1,
        upcoming: 1,
      },
    },
  ]);

  return stats ?? { ...EMPTY_APPOINTMENT_STATS };
};

const extractId = (field: unknown): string | null => {
  if (!field) {
    return null;
  }

  if (typeof field === "object" && "_id" in field) {
    const idVal = (field as { _id?: unknown })._id;
    return idVal ? String(idVal) : null;
  }

  return String(field);
};

/**
 * POST /api/appointments
 * Allows guests and authenticated users to book a property viewing appointment.
 */
export const createAppointment: RequestHandler = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedCreateBodyKeys(req.body);

    const { propertyId } = req.body;
    if (!isValidObjectId(propertyId)) {
      throw new AppError("Invalid property identifier", 400);
    }

    const visitorName = validateVisitorName(req.body.visitorName);
    const visitorPhone = validateVisitorPhone(req.body.visitorPhone);
    const appointmentDate = parseAppointmentDate(req.body.appointmentDate);
    const message = validateOptionalMessage(req.body.message);

    let resolvedVisitorEmail: string;
    if (req.user?.id) {
      if (req.body.visitorEmail !== undefined) {
        validateVisitorEmail(req.body.visitorEmail);
      }

      const account = await User.findById(req.user.id).select("email").lean();
      if (!account) {
        throw new AppError("Authenticated user no longer exists", 401);
      }

      // Always bind authenticated bookings to the verified account email.
      resolvedVisitorEmail = account.email.trim().toLowerCase();
    } else {
      resolvedVisitorEmail = validateVisitorEmail(req.body.visitorEmail);
    }

    const property = await Property.findById(propertyId)
      .select("_id owner status")
      .lean();
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (property.status !== "available") {
      throw new AppError(
        "Appointments can only be booked for available properties",
        400
      );
    }

    if (req.user?.id && property.owner.toString() === req.user.id) {
      throw new AppError(
        "Property owners cannot book viewings for their own properties",
        403
      );
    }

    const existingActiveBooking = await Appointment.exists({
      property: propertyId,
      visitorEmail: resolvedVisitorEmail,
      appointmentDate,
      status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    });

    if (existingActiveBooking) {
      throw new AppError(
        "An active appointment request already exists for this property, visitor, and time",
        409
      );
    }

    let createdAppointment;
    try {
      createdAppointment = await Appointment.create({
        property: propertyId,
        ...(req.user?.id ? { user: req.user.id } : {}),
        visitorName,
        visitorEmail: resolvedVisitorEmail,
        visitorPhone,
        appointmentDate,
        ...(message !== undefined ? { message } : {}),
        status: "pending",
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(
          "An active appointment request already exists for this property, visitor, and time",
          409
        );
      }
      throw error;
    }

    await createdAppointment.populate("property", SAFE_PROPERTY_PUBLIC_SELECT);

    void notifyAppointmentRequested({
      appointmentId: createdAppointment._id.toString(),
      propertyId,
      visitorName,
      visitorEmail: resolvedVisitorEmail,
      appointmentDate,
      ...(message !== undefined ? { message } : {}),
    });

    res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully",
      appointment: createdAppointment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/my-appointments
 * Returns paginated appointments owned by the authenticated user (matched strictly by user ID).
 */
export const getMyAppointments: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { status, dateFilter, pagination } = parseAppointmentListQuery(
      req.query,
      { allowPropertyId: false }
    );

    const filter: Record<string, unknown> = { user: req.user.id };
    if (status !== undefined) {
      filter.status = status;
    }
    if (dateFilter !== undefined) {
      filter.appointmentDate = dateFilter;
    }

    const result = await fetchPaginatedAppointments(
      filter,
      { appointmentDate: -1, _id: -1 },
      pagination
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/incoming
 * Returns paginated incoming appointment requests for properties owned by the authenticated user.
 */
export const getIncomingAppointments: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { status, propertyId, dateFilter, pagination } =
      parseAppointmentListQuery(req.query, { allowPropertyId: true });

    const ownedPropertyFilter: Record<string, unknown> = {
      owner: req.user.id,
    };
    if (propertyId !== undefined) {
      ownedPropertyFilter._id = propertyId;
    }

    const ownedProperties = await Property.find(ownedPropertyFilter)
      .select("_id")
      .lean();
    const ownedPropertyIds = ownedProperties.map((property) => property._id);

    if (ownedPropertyIds.length === 0) {
      res.status(200).json({
        success: true,
        appointments: [],
        pagination: {
          totalRecords: 0,
          totalPages: 0,
          currentPage: pagination.page,
          pageSize: pagination.limit,
        },
      });
      return;
    }

    const filter: Record<string, unknown> = {
      property: { $in: ownedPropertyIds },
    };
    if (status !== undefined) {
      filter.status = status;
    }
    if (dateFilter !== undefined) {
      filter.appointmentDate = dateFilter;
    }

    const result = await fetchPaginatedAppointments(
      filter,
      { appointmentDate: 1, _id: 1 },
      pagination
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/dashboard
 * Returns separate appointment summary statistics for requested and incoming appointments.
 */
export const getAppointmentDashboard: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const now = new Date();
    const requesterObjectId = new mongoose.Types.ObjectId(req.user.id);

    const ownedProperties = await Property.find({ owner: req.user.id })
      .select("_id")
      .lean();
    const ownedPropertyIds = ownedProperties.map((property) => property._id);

    const [requestedStats, incomingStats] = await Promise.all([
      aggregateAppointmentStats({ user: requesterObjectId }, now),
      ownedPropertyIds.length > 0
        ? aggregateAppointmentStats(
            { property: { $in: ownedPropertyIds } },
            now
          )
        : Promise.resolve({ ...EMPTY_APPOINTMENT_STATS }),
    ]);

    res.status(200).json({
      success: true,
      dashboard: {
        requested: requestedStats,
        incoming: incomingStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/:id
 * Returns appointment details to the authenticated requester, associated property owner, or admin.
 */
export const getAppointmentById: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid appointment identifier", 400);
    }

    const appointment = await Appointment.findById(id)
      .populate("property", SAFE_PROPERTY_WITH_OWNER_SELECT)
      .populate("user", "fullName email")
      .lean();

    if (!appointment) {
      throw new AppError("Appointment not found", 404);
    }

    const isAdmin = req.user.role === "admin";
    const requesterId = extractId(appointment.user);
    const isRequester = requesterId !== null && requesterId === req.user.id;

    const propertyOwnerId =
      appointment.property &&
      typeof appointment.property === "object" &&
      "owner" in appointment.property
        ? extractId((appointment.property as { owner?: unknown }).owner)
        : null;
    const isPropertyOwner =
      propertyOwnerId !== null && propertyOwnerId === req.user.id;

    if (!isAdmin && !isRequester && !isPropertyOwner) {
      throw new AppError(
        "You do not have permission to access this appointment",
        403
      );
    }

    const safeProperty =
      appointment.property &&
      typeof appointment.property === "object" &&
      "owner" in appointment.property
        ? (() => {
            const { owner: _owner, ...rest } = appointment.property as Record<
              string,
              unknown
            >;
            return rest;
          })()
        : appointment.property;

    res.status(200).json({
      success: true,
      appointment: {
        ...appointment,
        property: safeProperty,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/appointments/:id/status
 * Allows the associated property owner or an admin to transition an appointment's status atomically.
 */
export const updateAppointmentStatus: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid appointment identifier", 400);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedBodyKeys(req.body, ALLOWED_STATUS_UPDATE_FIELDS);

    const rawStatus = req.body.status;
    if (
      typeof rawStatus !== "string" ||
      !APPOINTMENT_STATUSES.includes(rawStatus as AppointmentStatus)
    ) {
      throw new AppError(
        `Invalid status: must be one of ${APPOINTMENT_STATUSES.join(", ")}`,
        400
      );
    }
    const targetStatus = rawStatus as AppointmentStatus;

    if (
      targetStatus !== "cancelled" &&
      req.body.cancellationReason !== undefined
    ) {
      throw new AppError(
        "cancellationReason is only permitted when status is 'cancelled'",
        400
      );
    }

    const cancellationReason =
      targetStatus === "cancelled"
        ? validateCancellationReason(req.body.cancellationReason)
        : undefined;

    const { appointment, property } =
      await loadAppointmentAndPropertyForMutation(id);

    const isAdmin = req.user.role === "admin";
    const isPropertyOwner = property.owner.toString() === req.user.id;
    if (!isAdmin && !isPropertyOwner) {
      throw new AppError(
        "You do not have permission to manage this appointment's status",
        403
      );
    }

    const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[appointment.status];
    if (!allowedNextStatuses.includes(targetStatus)) {
      throw new AppError(
        `Cannot transition appointment from '${appointment.status}' to '${targetStatus}'`,
        400
      );
    }

    if (targetStatus === "cancelled") {
      const cancelledAppointment = await executeAppointmentCancellation(
        id,
        appointment.status,
        cancellationReason!
      );

      res.status(200).json({
        success: true,
        message: "Appointment cancelled successfully",
        appointment: cancelledAppointment,
      });
      return;
    }

    const now = new Date();

    if (targetStatus === "confirmed") {
      if (property.status !== "available") {
        throw new AppError(
          "Cannot confirm an appointment for an unavailable property",
          400
        );
      }

      if (appointment.appointmentDate.getTime() <= now.getTime()) {
        throw new AppError(
          "Cannot confirm an appointment whose scheduled time has already passed",
          400
        );
      }

      const confirmedAppointment = await Appointment.findOneAndUpdate(
        {
          _id: id,
          status: "pending",
          appointmentDate: appointment.appointmentDate,
          $and: [{ appointmentDate: { $gt: now } }],
        },
        {
          $set: { status: "confirmed" },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      )
        .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
        .lean();

      if (!confirmedAppointment) {
        throw new AppError(
          "Appointment was modified concurrently. Please refresh and try again.",
          409
        );
      }

      void notifyAppointmentConfirmed({
        appointmentId: confirmedAppointment._id.toString(),
        propertyId: extractId(confirmedAppointment.property) ?? "",
        visitorName: confirmedAppointment.visitorName,
        visitorEmail: confirmedAppointment.visitorEmail,
        appointmentDate: confirmedAppointment.appointmentDate,
      });

      res.status(200).json({
        success: true,
        message: "Appointment confirmed successfully",
        appointment: confirmedAppointment,
      });
      return;
    }

    // targetStatus === "completed"
    if (appointment.appointmentDate.getTime() > now.getTime()) {
      throw new AppError(
        "Cannot mark an appointment as completed before its scheduled time",
        400
      );
    }

    const completedAppointment = await Appointment.findOneAndUpdate(
      {
        _id: id,
        status: "confirmed",
        appointmentDate: appointment.appointmentDate,
        $and: [{ appointmentDate: { $lte: now } }],
      },
      {
        $set: { status: "completed" },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
      .lean();

    if (!completedAppointment) {
      throw new AppError(
        "Appointment was modified concurrently. Please refresh and try again.",
        409
      );
    }

    void notifyAppointmentCompleted({
      appointmentId: completedAppointment._id.toString(),
      propertyId: extractId(completedAppointment.property) ?? "",
      visitorName: completedAppointment.visitorName,
      visitorEmail: completedAppointment.visitorEmail,
      appointmentDate: completedAppointment.appointmentDate,
    });

    res.status(200).json({
      success: true,
      message: "Appointment marked as completed",
      appointment: completedAppointment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/appointments/:id/cancel
 * Allows the authenticated requester, associated property owner, or admin to cancel an active appointment.
 */
export const cancelAppointment: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid appointment identifier", 400);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedBodyKeys(req.body, ALLOWED_CANCEL_FIELDS);

    const cancellationReason = validateCancellationReason(
      req.body.cancellationReason
    );

    const { appointment, property } =
      await loadAppointmentAndPropertyForMutation(id);

    const isAdmin = req.user.role === "admin";
    const requesterId = extractId(appointment.user);
    const isRequester = requesterId !== null && requesterId === req.user.id;
    const isPropertyOwner = property.owner.toString() === req.user.id;

    if (!isAdmin && !isRequester && !isPropertyOwner) {
      throw new AppError(
        "You do not have permission to cancel this appointment",
        403
      );
    }

    const cancelledAppointment = await executeAppointmentCancellation(
      id,
      appointment.status,
      cancellationReason
    );

    res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      appointment: cancelledAppointment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/appointments/:id/reschedule
 * Allows the authenticated requester, associated property owner, or admin to reschedule an active appointment.
 */
export const rescheduleAppointment: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid appointment identifier", 400);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedBodyKeys(req.body, ALLOWED_RESCHEDULE_FIELDS);

    const newAppointmentDate = parseAppointmentDate(req.body.appointmentDate);

    const { appointment, property } =
      await loadAppointmentAndPropertyForMutation(id);

    const isAdmin = req.user.role === "admin";
    const requesterId = extractId(appointment.user);
    const isRequester = requesterId !== null && requesterId === req.user.id;
    const isPropertyOwner = property.owner.toString() === req.user.id;

    if (!isAdmin && !isRequester && !isPropertyOwner) {
      throw new AppError(
        "You do not have permission to reschedule this appointment",
        403
      );
    }

    if (
      appointment.status !== "pending" &&
      appointment.status !== "confirmed"
    ) {
      throw new AppError(
        `Cannot reschedule an appointment with status '${appointment.status}'`,
        400
      );
    }

    if (property.status !== "available") {
      throw new AppError(
        "Cannot reschedule an appointment for an unavailable property",
        400
      );
    }

    if (newAppointmentDate.getTime() === appointment.appointmentDate.getTime()) {
      throw new AppError(
        "New appointment date must be different from the current appointment date",
        400
      );
    }

    const conflictingBooking = await Appointment.exists({
      _id: { $ne: id },
      property: appointment.property,
      visitorEmail: appointment.visitorEmail,
      appointmentDate: newAppointmentDate,
      status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    });

    if (conflictingBooking) {
      throw new AppError(
        "An active appointment request already exists for this property, visitor, and time",
        409
      );
    }

    let rescheduledAppointment;
    try {
      rescheduledAppointment = await Appointment.findOneAndUpdate(
        {
          _id: id,
          status: appointment.status,
          appointmentDate: appointment.appointmentDate,
        },
        {
          $set: {
            appointmentDate: newAppointmentDate,
            status: "pending",
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      )
        .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
        .lean();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(
          "An active appointment request already exists for this property, visitor, and time",
          409
        );
      }
      throw error;
    }

    if (!rescheduledAppointment) {
      throw new AppError(
        "Appointment was modified concurrently. Please refresh and try again.",
        409
      );
    }

    void notifyAppointmentRescheduled({
      appointmentId: rescheduledAppointment._id.toString(),
      propertyId: extractId(rescheduledAppointment.property) ?? "",
      visitorName: rescheduledAppointment.visitorName,
      visitorEmail: rescheduledAppointment.visitorEmail,
      previousAppointmentDate: appointment.appointmentDate,
      appointmentDate: rescheduledAppointment.appointmentDate,
    });

    res.status(200).json({
      success: true,
      message: "Appointment rescheduled successfully",
      appointment: rescheduledAppointment,
    });
  } catch (error) {
    next(error);
  }
};
