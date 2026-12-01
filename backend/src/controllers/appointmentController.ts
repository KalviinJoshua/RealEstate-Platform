import type { RequestHandler } from "express";
import { AppError } from "../middleware/errorMiddleware.js";
import { Appointment } from "../models/Appointment.js";
import { Property } from "../models/Property.js";
import { User } from "../models/User.js";
import { parsePaginationParams } from "../utils/propertyQuery.js";
import {
  EMAIL_REGEX,
  isPlainObject,
  isValidObjectId,
  PHONE_REGEX,
} from "../utils/validators.js";

const MAX_BOOKING_ADVANCE_DAYS = 90;
const MAX_BOOKING_ADVANCE_MS = MAX_BOOKING_ADVANCE_DAYS * 24 * 60 * 60 * 1000;
const MAX_MESSAGE_LENGTH = 1000;
const ACTIVE_APPOINTMENT_STATUSES = ["pending", "confirmed"] as const;

const SAFE_PROPERTY_PUBLIC_SELECT =
  "title location propertyType listingType price images status";
const SAFE_PROPERTY_WITH_OWNER_SELECT =
  "title location propertyType listingType price images status owner";

// Require explicit date-time with timezone (`Z` or `±HH:MM`) to avoid ambiguous local timestamps.
const ISO_8601_WITH_TZ_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i;

const ALLOWED_CREATE_FIELDS = new Set([
  "propertyId",
  "visitorName",
  "visitorEmail",
  "visitorPhone",
  "appointmentDate",
  "message",
]);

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

const ALLOWED_MY_APPOINTMENTS_QUERY_KEYS = new Set(["page", "limit"]);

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

const assertAllowedQueryKeys = (
  rawQuery: unknown,
  allowedKeys: ReadonlySet<string>
): Record<string, unknown> => {
  if (!isPlainObject(rawQuery)) {
    throw new AppError("Query parameters must be a plain object", 400);
  }

  for (const key of Object.keys(rawQuery)) {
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

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new AppError("Appointment date contains out-of-range components", 400);
  }

  // Verify calendar validity explicitly so invalid dates like Feb 30 never roll over.
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    throw new AppError("Appointment date is not a valid calendar date", 400);
  }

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

    const query = assertAllowedQueryKeys(
      req.query,
      ALLOWED_MY_APPOINTMENTS_QUERY_KEYS
    );
    const { page, limit, skip } = parsePaginationParams(query);

    const filter = { user: req.user.id };

    const [totalRecords, appointments] = await Promise.all([
      Appointment.countDocuments(filter),
      Appointment.find(filter)
        .sort({ appointmentDate: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate("property", SAFE_PROPERTY_PUBLIC_SELECT)
        .lean(),
    ]);

    const totalPages =
      totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);

    res.status(200).json({
      success: true,
      appointments,
      pagination: {
        totalRecords,
        totalPages,
        currentPage: page,
        pageSize: limit,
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
