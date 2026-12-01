import type { RequestHandler } from "express";
import type { SortOrder } from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { extractValidatedImages } from "../middleware/uploadMiddleware.js";
import {
  type IPropertyImage,
  type IPropertyLocation,
  LISTING_TYPES,
  type ListingType,
  MAX_PROPERTY_IMAGES,
  Property,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type PropertyStatus,
  type PropertyType,
} from "../models/Property.js";
import {
  cleanupUploadedImages,
  deletePropertyImageFromCloud,
  uploadPropertyImageToCloud,
} from "../services/imageKitService.js";
import {
  buildOwnerPropertyQuery,
  buildPublicPropertyQuery,
  MAX_FILTER_LOCATION_SUGGESTIONS,
  type PaginationParams,
  SORT_OPTION_METADATA,
} from "../utils/propertyQuery.js";
import {
  isPlainObject,
  isValidObjectId,
  POSTAL_CODE_REGEX,
} from "../utils/validators.js";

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

const fetchPaginatedProperties = async (
  filter: Record<string, unknown>,
  sort: Record<string, SortOrder>,
  { page, limit, skip }: PaginationParams
) => {
  const [totalRecords, properties] = await Promise.all([
    Property.countDocuments(filter),
    Property.find(filter)
      .sort(sort)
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

interface PropertyFiltersFacetResult {
  cities: Array<{ _id: string }>;
  states: Array<{ _id: string }>;
  ranges: Array<{
    minPrice: number | null;
    maxPrice: number | null;
    minArea: number | null;
    maxArea: number | null;
  }>;
}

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
 * GET /api/properties/filters
 * Publicly returns available property filter metadata and supported options.
 */
export const getPropertyFilters: RequestHandler = async (_req, res, next) => {
  try {
    const [facetResult] = await Property.aggregate<PropertyFiltersFacetResult>([
      { $match: { status: "available" } },
      {
        $facet: {
          cities: [
            { $match: { "location.city": { $type: "string", $ne: "" } } },
            { $group: { _id: "$location.city" } },
            { $sort: { _id: 1 } },
            { $limit: MAX_FILTER_LOCATION_SUGGESTIONS },
          ],
          states: [
            { $match: { "location.state": { $type: "string", $ne: "" } } },
            { $group: { _id: "$location.state" } },
            { $sort: { _id: 1 } },
            { $limit: MAX_FILTER_LOCATION_SUGGESTIONS },
          ],
          ranges: [
            {
              $group: {
                _id: null,
                minPrice: { $min: "$price" },
                maxPrice: { $max: "$price" },
                minArea: { $min: "$area" },
                maxArea: { $max: "$area" },
              },
            },
          ],
        },
      },
    ]);

    const range = facetResult?.ranges[0];

    res.status(200).json({
      success: true,
      filters: {
        propertyTypes: [...PROPERTY_TYPES],
        listingTypes: [...LISTING_TYPES],
        cities: (facetResult?.cities ?? []).map((entry) => entry._id),
        states: (facetResult?.states ?? []).map((entry) => entry._id),
        priceRange: {
          min: range?.minPrice ?? null,
          max: range?.maxPrice ?? null,
        },
        areaRange: {
          min: range?.minArea ?? null,
          max: range?.maxArea ?? null,
        },
        sortOptions: SORT_OPTION_METADATA,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/properties
 * Publicly lists available properties with validated filtering, sorting, and pagination.
 */
export const getProperties: RequestHandler = async (req, res, next) => {
  try {
    const { filter, sort, pagination } = buildPublicPropertyQuery(req.query);
    const result = await fetchPaginatedProperties(filter, sort, pagination);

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
 * Lists properties owned by the authenticated user with validated filtering, sorting, and pagination.
 */
export const getMyProperties: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { filter, sort, pagination } = buildOwnerPropertyQuery(
      req.query,
      req.user.id
    );
    const result = await fetchPaginatedProperties(filter, sort, pagination);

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

const assertCanUploadImagesToProperty = async (
  propertyId: string,
  userId: string,
  userRole: string
): Promise<{ existingCount: number }> => {
  const property = await Property.findById(propertyId)
    .select("owner status images")
    .lean();

  if (!property) {
    throw new AppError("Property not found", 404);
  }

  if (userRole !== "admin" && property.owner.toString() !== userId) {
    throw new AppError(
      "You do not have permission to upload images for this property",
      403
    );
  }

  if (property.status === "inactive") {
    throw new AppError("Cannot upload images to an inactive property", 400);
  }

  const existingCount = property.images.length;
  if (existingCount >= MAX_PROPERTY_IMAGES) {
    throw new AppError(
      `Property already has the maximum of ${MAX_PROPERTY_IMAGES} images`,
      409
    );
  }

  return { existingCount };
};

/**
 * Verifies authentication, property existence, ownership, status, and capacity before Multer buffers multipart data.
 */
export const verifyPropertyImageUploadAccess: RequestHandler = async (
  req,
  _res,
  next
) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    await assertCanUploadImagesToProperty(id, req.user.id, req.user.role);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/properties/:id/images
 * Uploads 1 to 4 validated images to ImageKit and atomically appends them to the property.
 */
export const uploadPropertyImages: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    const validatedFiles = extractValidatedImages(req.files);
    const { existingCount } = await assertCanUploadImagesToProperty(
      id,
      req.user.id,
      req.user.role
    );

    const remainingSlots = MAX_PROPERTY_IMAGES - existingCount;
    if (validatedFiles.length > remainingSlots) {
      throw new AppError(
        `Cannot upload ${validatedFiles.length} image(s); only ${remainingSlots} slot(s) remaining (max ${MAX_PROPERTY_IMAGES})`,
        400
      );
    }

    const uploadResults = await Promise.allSettled(
      validatedFiles.map((file) =>
        uploadPropertyImageToCloud({
          buffer: file.buffer,
          mimeType: file.mimeType,
          propertyId: id,
          originalName: file.originalName,
        })
      )
    );

    const uploadedImages: IPropertyImage[] = [];
    let firstUploadError: unknown = null;

    for (const result of uploadResults) {
      if (result.status === "fulfilled") {
        uploadedImages.push(result.value);
      } else if (!firstUploadError) {
        firstUploadError = result.reason;
      }
    }

    if (firstUploadError) {
      await cleanupUploadedImages(uploadedImages.map((img) => img.fileId));
      throw firstUploadError;
    }

    const uploadedFileIds = uploadedImages.map((img) => img.fileId);
    const maxAllowedExisting = MAX_PROPERTY_IMAGES - uploadedImages.length;

    const atomicFilter: Record<string, unknown> = {
      _id: id,
      status: { $ne: "inactive" },
      $expr: {
        $lte: [{ $size: { $ifNull: ["$images", []] } }, maxAllowedExisting],
      },
    };

    if (req.user.role !== "admin") {
      atomicFilter.owner = req.user.id;
    }

    let updatedProperty;
    try {
      updatedProperty = await Property.findOneAndUpdate(
        atomicFilter,
        {
          $push: {
            images: {
              $each: uploadedImages,
            },
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      )
        .populate("owner", "fullName")
        .lean();
    } catch (dbError) {
      await cleanupUploadedImages(uploadedFileIds);
      throw dbError;
    }

    if (!updatedProperty) {
      await cleanupUploadedImages(uploadedFileIds);

      const currentProperty = await Property.findById(id)
        .select("owner status")
        .lean();

      if (!currentProperty) {
        throw new AppError("Property not found", 404);
      }

      if (
        req.user.role !== "admin" &&
        currentProperty.owner.toString() !== req.user.id
      ) {
        throw new AppError(
          "You do not have permission to upload images for this property",
          403
        );
      }

      if (currentProperty.status === "inactive") {
        throw new AppError("Cannot upload images to an inactive property", 400);
      }

      throw new AppError(
        `Upload rejected because the property would exceed the maximum of ${MAX_PROPERTY_IMAGES} images`,
        409
      );
    }

    res.status(201).json({
      success: true,
      message: "Property images uploaded successfully",
      images: updatedProperty.images,
      property: updatedProperty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/properties/:id/images/:fileId
 * Atomically removes a verified image reference from MongoDB and deletes it from ImageKit.
 */
export const deletePropertyImageHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const { id, fileId: rawFileId } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid property identifier", 400);
    }

    if (typeof rawFileId !== "string") {
      throw new AppError("Invalid image file ID", 400);
    }

    const fileId = rawFileId.trim();
    if (fileId.length === 0 || fileId.length > 200 || /[\\/\s]/.test(fileId)) {
      throw new AppError("Invalid image file ID", 400);
    }

    const filter: Record<string, unknown> = {
      _id: id,
      "images.fileId": fileId,
    };
    if (req.user.role !== "admin") {
      filter.owner = req.user.id;
    }

    // Remove the MongoDB reference first so concurrent deletes fail safely and no broken URL remains if cloud deletion fails.
    const updatedProperty = await Property.findOneAndUpdate(
      filter,
      {
        $pull: {
          images: { fileId },
        },
      },
      {
        returnDocument: "after",
      }
    )
      .populate("owner", "fullName")
      .lean();

    if (!updatedProperty) {
      const existingProperty = await Property.findById(id)
        .select("owner")
        .lean();

      if (!existingProperty) {
        throw new AppError("Property not found", 404);
      }

      if (
        req.user.role !== "admin" &&
        existingProperty.owner.toString() !== req.user.id
      ) {
        throw new AppError(
          "You do not have permission to delete images from this property",
          403
        );
      }

      throw new AppError("Image not found on this property", 404);
    }

    try {
      await deletePropertyImageFromCloud(fileId, { ignoreNotFound: true });
    } catch {
      console.error(
        `Orphaned ImageKit file cleanup required for fileId=${fileId}`
      );
    }

    res.status(200).json({
      success: true,
      message: "Property image deleted successfully",
      images: updatedProperty.images,
      property: updatedProperty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/properties/:id/images/reorder
 * Reorders a property's existing images (first image acts as cover) with optimistic concurrency control.
 */
export const reorderPropertyImages: RequestHandler = async (req, res, next) => {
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

    const bodyKeys = Object.keys(req.body);
    if (bodyKeys.length !== 1 || bodyKeys[0] !== "fileIds") {
      throw new AppError(
        "Request body must contain only the 'fileIds' array",
        400
      );
    }

    const rawFileIds = req.body.fileIds;
    if (!Array.isArray(rawFileIds) || rawFileIds.length === 0) {
      throw new AppError("fileIds must be a non-empty array of strings", 400);
    }

    if (rawFileIds.length > MAX_PROPERTY_IMAGES) {
      throw new AppError(
        `fileIds cannot contain more than ${MAX_PROPERTY_IMAGES} items`,
        400
      );
    }

    const submittedIds: string[] = [];
    const seenIds = new Set<string>();

    for (const item of rawFileIds) {
      if (typeof item !== "string") {
        throw new AppError("Each item in fileIds must be a string", 400);
      }

      const trimmed = item.trim();
      if (!trimmed) {
        throw new AppError("fileIds cannot contain empty strings", 400);
      }

      if (seenIds.has(trimmed)) {
        throw new AppError("fileIds cannot contain duplicate values", 400);
      }

      seenIds.add(trimmed);
      submittedIds.push(trimmed);
    }

    const property = await Property.findById(id).select("owner images").lean();
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (
      req.user.role !== "admin" &&
      property.owner.toString() !== req.user.id
    ) {
      throw new AppError(
        "You do not have permission to reorder images for this property",
        403
      );
    }

    if (property.images.length === 0) {
      throw new AppError("Property has no images to reorder", 400);
    }

    if (submittedIds.length !== property.images.length) {
      throw new AppError(
        "Submitted fileIds must match the property's current images exactly",
        400
      );
    }

    const imageByFileId = new Map<string, IPropertyImage>();
    for (const image of property.images) {
      imageByFileId.set(image.fileId, image);
    }

    const reorderedImages: IPropertyImage[] = [];
    for (const fileId of submittedIds) {
      const matchedImage = imageByFileId.get(fileId);
      if (!matchedImage) {
        throw new AppError(
          `Image file ID '${fileId}' does not belong to this property`,
          400
        );
      }
      reorderedImages.push(matchedImage);
    }

    const expectedFileIds = property.images.map((image) => image.fileId);

    // Optimistic concurrency guard: only commit if the image set and count have not changed concurrently.
    const atomicFilter: Record<string, unknown> = {
      _id: id,
      $and: [
        {
          $expr: {
            $eq: [
              { $size: { $ifNull: ["$images", []] } },
              expectedFileIds.length,
            ],
          },
        },
        {
          "images.fileId": { $all: expectedFileIds },
        },
      ],
    };

    if (req.user.role !== "admin") {
      atomicFilter.owner = req.user.id;
    }

    const updatedProperty = await Property.findOneAndUpdate(
      atomicFilter,
      { $set: { images: reorderedImages } },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .select("images")
      .lean();

    if (!updatedProperty) {
      throw new AppError(
        "Property images were modified concurrently. Please refresh and try again.",
        409
      );
    }

    res.status(200).json({
      success: true,
      message: "Property images reordered successfully",
      images: updatedProperty.images,
    });
  } catch (error) {
    next(error);
  }
};
