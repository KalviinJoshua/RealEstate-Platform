import type { RequestHandler } from "express";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  type IPropertyLocation,
  LISTING_TYPES,
  type ListingType,
  Property,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type PropertyStatus,
  type PropertyType,
} from "../models/Property.js";
import {
  isPlainObject,
  isValidObjectId,
  POSTAL_CODE_REGEX,
} from "../utils/validators.js";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

const ALLOWED_CREATE_FIELDS = new Set([
  "title",
  "description",
  "propertyType",
  "listingType",
  "price",
  "location",
  "area",
  "bedrooms",
  "bathrooms",
  "amenities",
  "status",
]);

const ALLOWED_UPDATE_FIELDS = new Set([
  "title",
  "description",
  "propertyType",
  "listingType",
  "price",
  "location",
  "area",
  "bedrooms",
  "bathrooms",
  "amenities",
  "status",
]);

const FORBIDDEN_CLIENT_FIELDS = new Set([
  "owner",
  "images",
  "fileId",
  "fileIds",
  "imageKitFileId",
  "_id",
  "id",
  "__v",
  "createdAt",
  "updatedAt",
]);

const ALLOWED_LOCATION_FIELDS = new Set([
  "address",
  "city",
  "state",
  "postalCode",
]);

interface PaginationParams {
  page: number;
  limit: number;
}

const validateBoundedString = (
  value: unknown,
  fieldLabel: string,
  minLength: number,
  maxLength: number
): string => {
  if (typeof value !== "string") {
    throw new AppError(`${fieldLabel} must be a string`, 400);
  }

  const trimmed = value.trim();
  if (trimmed.length < minLength || trimmed.length > maxLength) {
    throw new AppError(
      `${fieldLabel} must be between ${minLength} and ${maxLength} characters`,
      400
    );
  }

  return trimmed;
};

const validateEnumValue = <T extends readonly string[]>(
  value: unknown,
  allowedValues: T,
  fieldLabel: string
): T[number] => {
  if (typeof value !== "string" || !allowedValues.includes(value)) {
    throw new AppError(
      `${fieldLabel} must be one of: ${allowedValues.join(", ")}`,
      400
    );
  }

  return value as T[number];
};

const validateFiniteNumber = (
  value: unknown,
  fieldLabel: string,
  min: number,
  max?: number,
  integerOnly = false
): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new AppError(`${fieldLabel} must be a finite number`, 400);
  }

  if (integerOnly && !Number.isInteger(value)) {
    throw new AppError(`${fieldLabel} must be a whole number`, 400);
  }

  if (value < min) {
    throw new AppError(`${fieldLabel} must be at least ${min}`, 400);
  }

  if (max !== undefined && value > max) {
    throw new AppError(`${fieldLabel} must not exceed ${max}`, 400);
  }

  return value;
};

const validateAmenities = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    throw new AppError("Amenities must be an array of strings", 400);
  }

  if (value.length > 50) {
    throw new AppError("Amenities can include at most 50 entries", 400);
  }

  const sanitized: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      throw new AppError("Each amenity must be a string", 400);
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      throw new AppError("Amenities cannot contain empty strings", 400);
    }

    if (trimmed.length > 60) {
      throw new AppError("Each amenity must not exceed 60 characters", 400);
    }

    sanitized.push(trimmed);
  }

  return sanitized;
};

const validateLocationFields = (
  rawLocation: unknown,
  requireAll: boolean
): Partial<IPropertyLocation> => {
  if (!isPlainObject(rawLocation)) {
    throw new AppError("Location must be a JSON object", 400);
  }

  const keys = Object.keys(rawLocation);
  if (keys.length === 0) {
    throw new AppError("Location cannot be empty", 400);
  }

  for (const key of keys) {
    if (!ALLOWED_LOCATION_FIELDS.has(key)) {
      throw new AppError(`Invalid location field: ${key}`, 400);
    }
  }

  const parsed: Partial<IPropertyLocation> = {};

  if (requireAll || rawLocation.address !== undefined) {
    parsed.address = validateBoundedString(
      rawLocation.address,
      "Address",
      3,
      200
    );
  }

  if (requireAll || rawLocation.city !== undefined) {
    parsed.city = validateBoundedString(rawLocation.city, "City", 2, 100);
  }

  if (requireAll || rawLocation.state !== undefined) {
    parsed.state = validateBoundedString(rawLocation.state, "State", 2, 100);
  }

  if (requireAll || rawLocation.postalCode !== undefined) {
    const postalCode = validateBoundedString(
      rawLocation.postalCode,
      "Postal code",
      3,
      12
    );
    if (!POSTAL_CODE_REGEX.test(postalCode)) {
      throw new AppError("Please provide a valid postal code", 400);
    }
    parsed.postalCode = postalCode;
  }

  return parsed;
};

const assertAllowedBodyKeys = (
  body: Record<string, unknown>,
  allowedKeys: Set<string>
): void => {
  for (const key of Object.keys(body)) {
    if (FORBIDDEN_CLIENT_FIELDS.has(key)) {
      throw new AppError(
        `Field '${key}' cannot be supplied or modified by the client`,
        400
      );
    }

    if (key.startsWith("$") || !allowedKeys.has(key)) {
      throw new AppError(`Field '${key}' is not permitted`, 400);
    }
  }
};

const parsePositiveIntQuery = (
  rawValue: unknown,
  paramName: string,
  defaultValue: number,
  maxValue?: number
): number => {
  if (rawValue === undefined) {
    return defaultValue;
  }

  if (typeof rawValue !== "string" || !/^\d+$/.test(rawValue.trim())) {
    throw new AppError(
      `Invalid pagination parameter: ${paramName} must be a positive integer`,
      400
    );
  }

  const parsed = Number(rawValue.trim());
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new AppError(
      `Invalid pagination parameter: ${paramName} must be at least 1`,
      400
    );
  }

  if (maxValue !== undefined && parsed > maxValue) {
    throw new AppError(
      `Invalid pagination parameter: ${paramName} cannot exceed ${maxValue}`,
      400
    );
  }

  return parsed;
};

const parsePaginationParams = (
  query: Record<string, unknown>
): PaginationParams => {
  return {
    page: parsePositiveIntQuery(query.page, "page", DEFAULT_PAGE),
    limit: parsePositiveIntQuery(
      query.limit,
      "limit",
      DEFAULT_LIMIT,
      MAX_LIMIT
    ),
  };
};

const fetchPaginatedProperties = async (
  filter: Record<string, unknown>,
  { page, limit }: PaginationParams
) => {
  const skip = (page - 1) * limit;

  const [totalRecords, properties] = await Promise.all([
    Property.countDocuments(filter),
    Property.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate("owner", "fullName")
      .lean(),
  ]);

  const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);

  return {
    properties,
    pagination: {
      totalRecords,
      totalPages,
      currentPage: page,
      pageSize: limit,
    },
  };
};

const extractOwnerId = (ownerField: unknown): string | null => {
  if (!ownerField) {
    return null;
  }

  if (typeof ownerField === "object" && "_id" in ownerField) {
    const idVal = (ownerField as { _id?: unknown })._id;
    return idVal ? String(idVal) : null;
  }

  return String(ownerField);
};

const updatePropertyWithOwnership = async (
  propertyId: string,
  userId: string,
  userRole: string,
  updateSet: Record<string, unknown>,
  forbiddenMessage: string
) => {
  const filter =
    userRole === "admin"
      ? { _id: propertyId }
      : { _id: propertyId, owner: userId };

  const updatedProperty = await Property.findOneAndUpdate(
    filter,
    { $set: updateSet },
    {
      returnDocument: "after",
      runValidators: true,
    }
  )
    .populate("owner", "fullName")
    .lean();

  if (!updatedProperty) {
    const exists = await Property.exists({ _id: propertyId });
    if (!exists) {
      throw new AppError("Property not found", 404);
    }

    throw new AppError(forbiddenMessage, 403);
  }

  return updatedProperty;
};

/**
 * POST /api/properties
 * Creates a new property owned by the authenticated user.
 */
export const createProperty: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedBodyKeys(req.body, ALLOWED_CREATE_FIELDS);

    if (req.body.status !== undefined && req.body.status !== "available") {
      throw new AppError(
        "New properties must be created with status 'available'",
        400
      );
    }

    const title = validateBoundedString(
      req.body.title,
      "Property title",
      3,
      150
    );
    const description = validateBoundedString(
      req.body.description,
      "Property description",
      10,
      5000
    );
    const propertyType = validateEnumValue(
      req.body.propertyType,
      PROPERTY_TYPES,
      "Property type"
    ) as PropertyType;
    const listingType = validateEnumValue(
      req.body.listingType,
      LISTING_TYPES,
      "Listing type"
    ) as ListingType;
    const price = validateFiniteNumber(req.body.price, "Price", 0);
    const location = validateLocationFields(
      req.body.location,
      true
    ) as IPropertyLocation;
    const area = validateFiniteNumber(req.body.area, "Area", 1);

    const bedrooms =
      req.body.bedrooms !== undefined
        ? validateFiniteNumber(req.body.bedrooms, "Bedrooms", 0, 100, true)
        : undefined;
    const bathrooms =
      req.body.bathrooms !== undefined
        ? validateFiniteNumber(req.body.bathrooms, "Bathrooms", 0, 100, false)
        : undefined;
    const amenities =
      req.body.amenities !== undefined
        ? validateAmenities(req.body.amenities)
        : [];

    const createdProperty = await Property.create({
      title,
      description,
      propertyType,
      listingType,
      price,
      location,
      area,
      ...(bedrooms !== undefined ? { bedrooms } : {}),
      ...(bathrooms !== undefined ? { bathrooms } : {}),
      amenities,
      images: [],
      owner: req.user.id,
      status: "available",
    });

    await createdProperty.populate("owner", "fullName");

    res.status(201).json({
      success: true,
      message: "Property created successfully",
      property: createdProperty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/properties
 * Publicly lists available properties, newest first, with pagination.
 */
export const getProperties: RequestHandler = async (req, res, next) => {
  try {
    const paginationParams = parsePaginationParams(
      req.query as Record<string, unknown>
    );
    const result = await fetchPaginatedProperties(
      { status: "available" },
      paginationParams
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
 * GET /api/properties/my-properties
 * Lists properties owned by the authenticated user across all statuses.
 */
export const getMyProperties: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const paginationParams = parsePaginationParams(
      req.query as Record<string, unknown>
    );
    const result = await fetchPaginatedProperties(
      { owner: req.user.id },
      paginationParams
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
 * GET /api/properties/:id
 * Publicly retrieves a single available property by ObjectId.
 */
export const getPropertyById: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    const property = await Property.findOne({
      _id: id,
      status: "available",
    })
      .populate("owner", "fullName")
      .lean();

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    res.status(200).json({
      success: true,
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/properties/my-properties/:id
 * Allows the property owner or an admin to retrieve a property regardless of status.
 */
export const getMyPropertyById: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    const property = await Property.findById(id)
      .populate("owner", "fullName")
      .lean();

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    const ownerId = extractOwnerId(property.owner);
    if (req.user.role !== "admin" && ownerId !== req.user.id) {
      throw new AppError(
        "You do not have permission to access this property",
        403
      );
    }

    res.status(200).json({
      success: true,
      property,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/properties/:id
 * Allows only the property owner or an admin to update whitelisted property fields.
 */
export const updateProperty: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    assertAllowedBodyKeys(req.body, ALLOWED_UPDATE_FIELDS);

    const updateSet: Record<string, unknown> = {};

    if (req.body.title !== undefined) {
      updateSet.title = validateBoundedString(
        req.body.title,
        "Property title",
        3,
        150
      );
    }

    if (req.body.description !== undefined) {
      updateSet.description = validateBoundedString(
        req.body.description,
        "Property description",
        10,
        5000
      );
    }

    if (req.body.propertyType !== undefined) {
      updateSet.propertyType = validateEnumValue(
        req.body.propertyType,
        PROPERTY_TYPES,
        "Property type"
      ) as PropertyType;
    }

    if (req.body.listingType !== undefined) {
      updateSet.listingType = validateEnumValue(
        req.body.listingType,
        LISTING_TYPES,
        "Listing type"
      ) as ListingType;
    }

    if (req.body.price !== undefined) {
      updateSet.price = validateFiniteNumber(req.body.price, "Price", 0);
    }

    if (req.body.area !== undefined) {
      updateSet.area = validateFiniteNumber(req.body.area, "Area", 1);
    }

    if (req.body.bedrooms !== undefined) {
      updateSet.bedrooms = validateFiniteNumber(
        req.body.bedrooms,
        "Bedrooms",
        0,
        100,
        true
      );
    }

    if (req.body.bathrooms !== undefined) {
      updateSet.bathrooms = validateFiniteNumber(
        req.body.bathrooms,
        "Bathrooms",
        0,
        100,
        false
      );
    }

    if (req.body.amenities !== undefined) {
      updateSet.amenities = validateAmenities(req.body.amenities);
    }

    if (req.body.status !== undefined) {
      updateSet.status = validateEnumValue(
        req.body.status,
        PROPERTY_STATUSES,
        "Property status"
      ) as PropertyStatus;
    }

    if (req.body.location !== undefined) {
      const partialLocation = validateLocationFields(req.body.location, false);
      // Use dot notation so omitted nested location subfields remain untouched.
      for (const [key, value] of Object.entries(partialLocation)) {
        updateSet[`location.${key}`] = value;
      }
    }

    if (Object.keys(updateSet).length === 0) {
      throw new AppError("No valid update fields provided", 400);
    }

    const updatedProperty = await updatePropertyWithOwnership(
      id,
      req.user.id,
      req.user.role,
      updateSet,
      "You do not have permission to modify this property"
    );

    res.status(200).json({
      success: true,
      message: "Property updated successfully",
      property: updatedProperty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/properties/:id
 * Soft-deletes a property by setting its status to inactive while preserving appointments and images.
 */
export const deleteProperty: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    const deactivatedProperty = await updatePropertyWithOwnership(
      id,
      req.user.id,
      req.user.role,
      { status: "inactive" },
      "You do not have permission to delete this property"
    );

    res.status(200).json({
      success: true,
      message: "Property deactivated successfully",
      property: deactivatedProperty,
    });
  } catch (error) {
    next(error);
  }
};
