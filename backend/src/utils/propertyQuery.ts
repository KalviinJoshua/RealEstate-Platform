import type { SortOrder } from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  LISTING_TYPES,
  type ListingType,
  PROPERTY_STATUSES,
  type PropertyStatus,
  PROPERTY_TYPES,
  type PropertyType,
} from "../models/Property.js";
import { isPlainObject } from "./validators.js";

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 12;
export const MAX_LIMIT = 50;
export const MAX_PAGE = 1000;
// Cap maximum offset to avoid deep-skip MongoDB scans on shared clusters.
export const MAX_SKIP = 10000;

export const MAX_SEARCH_LENGTH = 100;
export const MAX_LOCATION_FILTER_LENGTH = 100;
export const MAX_POSTAL_CODE_LENGTH = 12;
export const MAX_AMENITIES_FILTER = 10;
export const MAX_AMENITY_LENGTH = 60;
export const MAX_FILTER_LOCATION_SUGGESTIONS = 100;

const POSTAL_CODE_FILTER_REGEX = /^[A-Za-z0-9\s-]+$/;
const INTEGER_STRING_REGEX = /^\d+$/;
const DECIMAL_STRING_REGEX = /^(?:\d+(?:\.\d+)?|\.\d+)$/;

export const SORT_OPTIONS = [
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "area_asc",
  "area_desc",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export interface SortOptionMetadata {
  value: SortOption;
  label: string;
}

export const SORT_OPTION_METADATA: readonly SortOptionMetadata[] = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "area_asc", label: "Area: Small to Large" },
  { value: "area_desc", label: "Area: Large to Small" },
];

const SORT_OPTION_MAP: Record<SortOption, Record<string, SortOrder>> = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: -1 },
  area_asc: { area: 1, _id: 1 },
  area_desc: { area: -1, _id: -1 },
};

const ALLOWED_PUBLIC_QUERY_KEYS = new Set([
  "search",
  "location",
  "city",
  "state",
  "postalCode",
  "propertyType",
  "listingType",
  "minPrice",
  "maxPrice",
  "minArea",
  "maxArea",
  "bedrooms",
  "bathrooms",
  "amenities",
  "sort",
  "page",
  "limit",
]);

const ALLOWED_OWNER_QUERY_KEYS = new Set([
  "search",
  "propertyType",
  "listingType",
  "status",
  "sort",
  "page",
  "limit",
]);

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface BuiltPropertyQuery {
  filter: Record<string, unknown>;
  sort: Record<string, SortOrder>;
  pagination: PaginationParams;
}

/**
 * Escapes all regular expression metacharacters so user input is matched literally.
 */
export const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Trims surrounding whitespace and collapses internal whitespace sequences.
 */
export const normalizeSearchInput = (value: string): string => {
  return value.trim().replace(/\s+/g, " ");
};

const assertAllowedQueryKeys = (
  rawQuery: unknown,
  allowedKeys: ReadonlySet<string>
): Record<string, unknown> => {
  if (!isPlainObject(rawQuery)) {
    throw new AppError("Query parameters must be a plain object", 400);
  }

  for (const key of Object.keys(rawQuery)) {
    if (key === "owner") {
      throw new AppError("Query parameter 'owner' is not permitted", 400);
    }

    if (key === "status" && !allowedKeys.has("status")) {
      throw new AppError(
        "Public queries cannot override the available property status filter",
        400
      );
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

const extractSingleStringParam = (
  query: Record<string, unknown>,
  key: string
): string | undefined => {
  const rawValue = query[key];
  if (rawValue === undefined) {
    return undefined;
  }

  if (typeof rawValue !== "string") {
    throw new AppError(
      `Invalid filter parameter '${key}': expected a single string value`,
      400
    );
  }

  return rawValue;
};

const parseOptionalTextFilter = (
  query: Record<string, unknown>,
  key: string,
  label: string,
  maxLength: number
): string | undefined => {
  const rawValue = extractSingleStringParam(query, key);
  if (rawValue === undefined) {
    return undefined;
  }

  const normalized = normalizeSearchInput(rawValue);
  if (normalized.length === 0) {
    return undefined;
  }

  if (normalized.length > maxLength) {
    throw new AppError(
      `${label} must not exceed ${maxLength} characters`,
      400
    );
  }

  return normalized;
};

const parseOptionalEnumFilter = <T extends readonly string[]>(
  query: Record<string, unknown>,
  key: string,
  allowedValues: T,
  label: string
): T[number] | undefined => {
  const rawValue = extractSingleStringParam(query, key);
  if (rawValue === undefined) {
    return undefined;
  }

  if (!allowedValues.includes(rawValue)) {
    throw new AppError(
      `Invalid ${label}: must be one of ${allowedValues.join(", ")}`,
      400
    );
  }

  return rawValue as T[number];
};

const parseOptionalNumberFilter = (
  query: Record<string, unknown>,
  key: string,
  label: string,
  options: { integerOnly?: boolean; min?: number; max?: number } = {}
): number | undefined => {
  const rawValue = extractSingleStringParam(query, key);
  if (rawValue === undefined) {
    return undefined;
  }

  const trimmed = rawValue.trim();
  const {
    integerOnly = false,
    min = 0,
    max = Number.MAX_SAFE_INTEGER,
  } = options;
  const formatRegex = integerOnly ? INTEGER_STRING_REGEX : DECIMAL_STRING_REGEX;

  if (!formatRegex.test(trimmed)) {
    throw new AppError(
      integerOnly
        ? `Invalid ${label}: must be a non-negative whole number`
        : `Invalid ${label}: must be a non-negative finite number`,
      400
    );
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new AppError(`Invalid ${label}: must be a finite number`, 400);
  }

  if (integerOnly && !Number.isSafeInteger(parsed)) {
    throw new AppError(`Invalid ${label}: must be a safe integer`, 400);
  }

  if (parsed < min) {
    throw new AppError(`Invalid ${label}: must be at least ${min}`, 400);
  }

  if (parsed > max) {
    throw new AppError(`Invalid ${label}: cannot exceed ${max}`, 400);
  }

  return parsed;
};

const parseOptionalAmenitiesFilter = (
  query: Record<string, unknown>
): string[] | undefined => {
  const rawValue = extractSingleStringParam(query, "amenities");
  if (rawValue === undefined) {
    return undefined;
  }

  if (rawValue.trim().length === 0) {
    return undefined;
  }

  const rawItems = rawValue.split(",");
  if (rawItems.length > MAX_AMENITIES_FILTER) {
    throw new AppError(
      `Amenities filter can include at most ${MAX_AMENITIES_FILTER} items`,
      400
    );
  }

  const uniqueAmenities: string[] = [];
  const seenLower = new Set<string>();

  for (const item of rawItems) {
    const normalized = normalizeSearchInput(item);
    if (normalized.length === 0) {
      throw new AppError(
        "Amenities filter cannot contain empty values",
        400
      );
    }

    if (normalized.length > MAX_AMENITY_LENGTH) {
      throw new AppError(
        `Each amenity filter must not exceed ${MAX_AMENITY_LENGTH} characters`,
        400
      );
    }

    const lowerKey = normalized.toLowerCase();
    if (!seenLower.has(lowerKey)) {
      seenLower.add(lowerKey);
      uniqueAmenities.push(normalized);
    }
  }

  return uniqueAmenities;
};

const parseSortOption = (
  query: Record<string, unknown>
): Record<string, SortOrder> => {
  const rawSort = extractSingleStringParam(query, "sort");
  if (rawSort === undefined) {
    return { ...SORT_OPTION_MAP.newest };
  }

  if (!SORT_OPTIONS.includes(rawSort as SortOption)) {
    throw new AppError(
      `Invalid sort option: must be one of ${SORT_OPTIONS.join(", ")}`,
      400
    );
  }

  return { ...SORT_OPTION_MAP[rawSort as SortOption] };
};

/**
 * Validates pagination query parameters and enforces a maximum skip offset.
 */
export const parsePaginationParams = (
  query: Record<string, unknown>
): PaginationParams => {
  const page =
    parseOptionalNumberFilter(query, "page", "pagination parameter 'page'", {
      integerOnly: true,
      min: 1,
      max: MAX_PAGE,
    }) ?? DEFAULT_PAGE;

  const limit =
    parseOptionalNumberFilter(query, "limit", "pagination parameter 'limit'", {
      integerOnly: true,
      min: 1,
      max: MAX_LIMIT,
    }) ?? DEFAULT_LIMIT;

  const skip = (page - 1) * limit;
  if (skip > MAX_SKIP) {
    throw new AppError(
      `Pagination offset cannot exceed ${MAX_SKIP} records`,
      400
    );
  }

  return { page, limit, skip };
};

const buildKeywordSearchClause = (search: string): Record<string, unknown> => {
  const regex = new RegExp(escapeRegex(search), "i");
  return {
    $or: [
      { title: regex },
      { description: regex },
      { "location.address": regex },
      { "location.city": regex },
      { "location.state": regex },
      { "location.postalCode": regex },
    ],
  };
};

const buildLocationSearchClause = (
  location: string
): Record<string, unknown> => {
  const regex = new RegExp(escapeRegex(location), "i");
  return {
    $or: [
      { "location.city": regex },
      { "location.state": regex },
      { "location.address": regex },
      { "location.postalCode": regex },
    ],
  };
};

const attachOrClauses = (
  filter: Record<string, unknown>,
  orClauses: Record<string, unknown>[]
): void => {
  if (orClauses.length === 1) {
    filter.$or = orClauses[0].$or;
  } else if (orClauses.length > 1) {
    // Preserve both independent OR groups by combining them under $and.
    filter.$and = orClauses;
  }
};

/**
 * Parses, validates, and builds the MongoDB query, sort, and pagination config
 * for public property search (`GET /api/properties`).
 */
export const buildPublicPropertyQuery = (
  rawQuery: unknown
): BuiltPropertyQuery => {
  const query = assertAllowedQueryKeys(rawQuery, ALLOWED_PUBLIC_QUERY_KEYS);

  const search = parseOptionalTextFilter(
    query,
    "search",
    "Search query",
    MAX_SEARCH_LENGTH
  );
  const location = parseOptionalTextFilter(
    query,
    "location",
    "Location filter",
    MAX_LOCATION_FILTER_LENGTH
  );
  const city = parseOptionalTextFilter(
    query,
    "city",
    "City filter",
    MAX_LOCATION_FILTER_LENGTH
  );
  const state = parseOptionalTextFilter(
    query,
    "state",
    "State filter",
    MAX_LOCATION_FILTER_LENGTH
  );
  const postalCode = parseOptionalTextFilter(
    query,
    "postalCode",
    "Postal code filter",
    MAX_POSTAL_CODE_LENGTH
  );

  if (postalCode !== undefined && !POSTAL_CODE_FILTER_REGEX.test(postalCode)) {
    throw new AppError(
      "Invalid postal code filter: only letters, numbers, spaces, and hyphens are allowed",
      400
    );
  }

  const propertyType = parseOptionalEnumFilter(
    query,
    "propertyType",
    PROPERTY_TYPES,
    "property type"
  ) as PropertyType | undefined;
  const listingType = parseOptionalEnumFilter(
    query,
    "listingType",
    LISTING_TYPES,
    "listing type"
  ) as ListingType | undefined;

  const minPrice = parseOptionalNumberFilter(query, "minPrice", "minPrice");
  const maxPrice = parseOptionalNumberFilter(query, "maxPrice", "maxPrice");
  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw new AppError("minPrice cannot be greater than maxPrice", 400);
  }

  const minArea = parseOptionalNumberFilter(query, "minArea", "minArea");
  const maxArea = parseOptionalNumberFilter(query, "maxArea", "maxArea");
  if (minArea !== undefined && maxArea !== undefined && minArea > maxArea) {
    throw new AppError("minArea cannot be greater than maxArea", 400);
  }

  const bedrooms = parseOptionalNumberFilter(query, "bedrooms", "bedrooms", {
    integerOnly: true,
  });
  const bathrooms = parseOptionalNumberFilter(query, "bathrooms", "bathrooms");
  const amenities = parseOptionalAmenitiesFilter(query);

  const sort = parseSortOption(query);
  const pagination = parsePaginationParams(query);

  // Public listings must always be restricted to available properties.
  const filter: Record<string, unknown> = { status: "available" };
  const orClauses: Record<string, unknown>[] = [];

  if (search !== undefined) {
    orClauses.push(buildKeywordSearchClause(search));
  }

  if (location !== undefined) {
    orClauses.push(buildLocationSearchClause(location));
  }

  attachOrClauses(filter, orClauses);

  if (city !== undefined) {
    filter["location.city"] = new RegExp(`^${escapeRegex(city)}$`, "i");
  }

  if (state !== undefined) {
    filter["location.state"] = new RegExp(`^${escapeRegex(state)}$`, "i");
  }

  if (postalCode !== undefined) {
    filter["location.postalCode"] = new RegExp(
      `^${escapeRegex(postalCode)}$`,
      "i"
    );
  }

  if (propertyType !== undefined) {
    filter.propertyType = propertyType;
  }

  if (listingType !== undefined) {
    filter.listingType = listingType;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
    };
  }

  if (minArea !== undefined || maxArea !== undefined) {
    filter.area = {
      ...(minArea !== undefined ? { $gte: minArea } : {}),
      ...(maxArea !== undefined ? { $lte: maxArea } : {}),
    };
  }

  if (bedrooms !== undefined) {
    filter.bedrooms = { $gte: bedrooms };
  }

  if (bathrooms !== undefined) {
    filter.bathrooms = { $gte: bathrooms };
  }

  if (amenities !== undefined && amenities.length > 0) {
    filter.amenities = {
      $all: amenities.map((item) => new RegExp(`^${escapeRegex(item)}$`, "i")),
    };
  }

  return { filter, sort, pagination };
};

/**
 * Parses, validates, and builds the MongoDB query, sort, and pagination config
 * for authenticated owner property listings (`GET /api/properties/my-properties`).
 */
export const buildOwnerPropertyQuery = (
  rawQuery: unknown,
  ownerId: string
): BuiltPropertyQuery => {
  const query = assertAllowedQueryKeys(rawQuery, ALLOWED_OWNER_QUERY_KEYS);

  const search = parseOptionalTextFilter(
    query,
    "search",
    "Search query",
    MAX_SEARCH_LENGTH
  );
  const propertyType = parseOptionalEnumFilter(
    query,
    "propertyType",
    PROPERTY_TYPES,
    "property type"
  ) as PropertyType | undefined;
  const listingType = parseOptionalEnumFilter(
    query,
    "listingType",
    LISTING_TYPES,
    "listing type"
  ) as ListingType | undefined;
  const status = parseOptionalEnumFilter(
    query,
    "status",
    PROPERTY_STATUSES,
    "property status"
  ) as PropertyStatus | undefined;

  const sort = parseSortOption(query);
  const pagination = parsePaginationParams(query);

  // Always scope to the authenticated owner regardless of query input.
  const filter: Record<string, unknown> = { owner: ownerId };

  if (search !== undefined) {
    attachOrClauses(filter, [buildKeywordSearchClause(search)]);
  }

  if (propertyType !== undefined) {
    filter.propertyType = propertyType;
  }

  if (listingType !== undefined) {
    filter.listingType = listingType;
  }

  if (status !== undefined) {
    filter.status = status;
  }

  return { filter, sort, pagination };
};
