import {
  LISTING_TYPES,
  PROPERTY_SORT_OPTIONS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type ListingType,
  type OwnerPropertyFilters,
  type PropertyFilters,
  type PropertySortOption,
  type PropertyType,
} from "../types/property.ts";
import {
  formatListingTypeLabel,
  formatPropertyPrice,
  formatPropertyTypeLabel,
} from "./propertyFormat.ts";

export const DEFAULT_PROPERTY_PAGE = 1;
export const DEFAULT_PROPERTY_LIMIT = 12;
export const MAX_PROPERTY_LIMIT = 50;
export const MAX_PROPERTY_PAGE = 1000;
export const MAX_PROPERTY_SKIP = 10000;

export const MAX_SEARCH_LENGTH = 100;
export const MAX_LOCATION_FILTER_LENGTH = 100;
export const MAX_POSTAL_CODE_LENGTH = 12;
export const MAX_AMENITIES_FILTER = 10;
export const MAX_AMENITY_LENGTH = 60;

export const POSTAL_CODE_FILTER_REGEX = /^[A-Za-z0-9\s-]+$/;
const INTEGER_STRING_REGEX = /^\d+$/;
const DECIMAL_STRING_REGEX = /^(?:\d+(?:\.\d+)?|\.\d+)$/;

export interface PropertyFilterDraft {
  search: string;
  location: string;
  city: string;
  state: string;
  postalCode: string;
  propertyType: "" | PropertyType;
  listingType: "" | ListingType;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  bedrooms: string;
  bathrooms: string;
  amenities: string;
}

export interface PropertyFilterErrors {
  search?: string;
  location?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  minPrice?: string;
  maxPrice?: string;
  minArea?: string;
  maxArea?: string;
  bedrooms?: string;
  bathrooms?: string;
  amenities?: string;
}

export interface ActiveFilterChip {
  key: keyof PropertyFilters;
  label: string;
  value?: string;
}

const collapseWhitespace = (value: string): string => {
  return value.trim().replace(/\s+/g, " ");
};

const parseSanitizedText = (
  rawValue: string | null,
  maxLength: number
): string | undefined => {
  if (rawValue === null) {
    return undefined;
  }
  const normalized = collapseWhitespace(rawValue);
  if (normalized.length === 0 || normalized.length > maxLength) {
    return undefined;
  }
  return normalized;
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

const parseSanitizedNumber = (
  rawValue: string | null,
  options: { integerOnly?: boolean; min?: number; max?: number } = {}
): number | undefined => {
  if (rawValue === null) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return undefined;
  }

  const {
    integerOnly = false,
    min = 0,
    max = Number.MAX_SAFE_INTEGER,
  } = options;
  const regex = integerOnly ? INTEGER_STRING_REGEX : DECIMAL_STRING_REGEX;
  if (!regex.test(trimmed)) {
    return undefined;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  if (integerOnly && !Number.isSafeInteger(parsed)) {
    return undefined;
  }
  if (parsed < min || parsed > max) {
    return undefined;
  }

  return parsed;
};

export const parseAmenitiesList = (
  rawValue: string
): { items: string[]; error?: string } => {
  if (rawValue.trim().length === 0) {
    return { items: [] };
  }

  const parts = rawValue
    .split(",")
    .map((part) => collapseWhitespace(part))
    .filter((part) => part.length > 0);

  if (parts.length > MAX_AMENITIES_FILTER) {
    return {
      items: [],
      error: `Enter at most ${MAX_AMENITIES_FILTER} amenities.`,
    };
  }

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const item of parts) {
    if (item.length > MAX_AMENITY_LENGTH) {
      return {
        items: [],
        error: `Each amenity must not exceed ${MAX_AMENITY_LENGTH} characters.`,
      };
    }
    const lower = item.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(item);
    }
  }

  return { items: unique };
};

export const parsePropertyFiltersFromSearchParams = (
  searchParams: URLSearchParams
): PropertyFilters => {
  const search = parseSanitizedText(
    searchParams.get("search"),
    MAX_SEARCH_LENGTH
  );
  const location = parseSanitizedText(
    searchParams.get("location"),
    MAX_LOCATION_FILTER_LENGTH
  );
  const city = parseSanitizedText(
    searchParams.get("city"),
    MAX_LOCATION_FILTER_LENGTH
  );
  const state = parseSanitizedText(
    searchParams.get("state"),
    MAX_LOCATION_FILTER_LENGTH
  );
  const rawPostal = parseSanitizedText(
    searchParams.get("postalCode"),
    MAX_POSTAL_CODE_LENGTH
  );
  const postalCode =
    rawPostal && POSTAL_CODE_FILTER_REGEX.test(rawPostal)
      ? rawPostal
      : undefined;

  const propertyType = parseSanitizedEnum(
    searchParams.get("propertyType"),
    PROPERTY_TYPES
  );
  const listingType = parseSanitizedEnum(
    searchParams.get("listingType"),
    LISTING_TYPES
  );

  const minPrice = parseSanitizedNumber(searchParams.get("minPrice"));
  let maxPrice = parseSanitizedNumber(searchParams.get("maxPrice"));
  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    maxPrice = undefined;
  }

  const minArea = parseSanitizedNumber(searchParams.get("minArea"));
  let maxArea = parseSanitizedNumber(searchParams.get("maxArea"));
  if (minArea !== undefined && maxArea !== undefined && minArea > maxArea) {
    maxArea = undefined;
  }

  const bedrooms = parseSanitizedNumber(searchParams.get("bedrooms"), {
    integerOnly: true,
    min: 0,
    max: 100,
  });
  const bathrooms = parseSanitizedNumber(searchParams.get("bathrooms"), {
    integerOnly: false,
    min: 0,
    max: 100,
  });

  const rawAmenities = searchParams.get("amenities");
  const parsedAmenities = rawAmenities
    ? parseAmenitiesList(rawAmenities)
    : { items: [] };
  const amenities =
    !parsedAmenities.error && parsedAmenities.items.length > 0
      ? parsedAmenities.items
      : undefined;

  const sort =
    parseSanitizedEnum(searchParams.get("sort"), PROPERTY_SORT_OPTIONS) ??
    "newest";

  const limit =
    parseSanitizedNumber(searchParams.get("limit"), {
      integerOnly: true,
      min: 1,
      max: MAX_PROPERTY_LIMIT,
    }) ?? DEFAULT_PROPERTY_LIMIT;

  let page =
    parseSanitizedNumber(searchParams.get("page"), {
      integerOnly: true,
      min: 1,
      max: MAX_PROPERTY_PAGE,
    }) ?? DEFAULT_PROPERTY_PAGE;

  if ((page - 1) * limit > MAX_PROPERTY_SKIP) {
    page = DEFAULT_PROPERTY_PAGE;
  }

  return {
    ...(search ? { search } : {}),
    ...(location ? { location } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(postalCode ? { postalCode } : {}),
    ...(propertyType ? { propertyType } : {}),
    ...(listingType ? { listingType } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(minArea !== undefined ? { minArea } : {}),
    ...(maxArea !== undefined ? { maxArea } : {}),
    ...(bedrooms !== undefined ? { bedrooms } : {}),
    ...(bathrooms !== undefined ? { bathrooms } : {}),
    ...(amenities ? { amenities } : {}),
    sort,
    page,
    limit,
  };
};

export const buildSearchParamsFromFilters = (
  filters: PropertyFilters
): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.location) params.set("location", filters.location);
  if (filters.city) params.set("city", filters.city);
  if (filters.state) params.set("state", filters.state);
  if (filters.postalCode) params.set("postalCode", filters.postalCode);
  if (filters.propertyType) params.set("propertyType", filters.propertyType);
  if (filters.listingType) params.set("listingType", filters.listingType);
  if (filters.minPrice !== undefined)
    params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined)
    params.set("maxPrice", String(filters.maxPrice));
  if (filters.minArea !== undefined)
    params.set("minArea", String(filters.minArea));
  if (filters.maxArea !== undefined)
    params.set("maxArea", String(filters.maxArea));
  if (filters.bedrooms !== undefined)
    params.set("bedrooms", String(filters.bedrooms));
  if (filters.bathrooms !== undefined)
    params.set("bathrooms", String(filters.bathrooms));
  if (filters.amenities && filters.amenities.length > 0) {
    params.set("amenities", filters.amenities.join(","));
  }
  if (filters.sort && filters.sort !== "newest") {
    params.set("sort", filters.sort);
  }
  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.limit && filters.limit !== DEFAULT_PROPERTY_LIMIT) {
    params.set("limit", String(filters.limit));
  }

  return params;
};

export const filtersToDraft = (
  filters: PropertyFilters
): PropertyFilterDraft => ({
  search: filters.search ?? "",
  location: filters.location ?? "",
  city: filters.city ?? "",
  state: filters.state ?? "",
  postalCode: filters.postalCode ?? "",
  propertyType: filters.propertyType ?? "",
  listingType: filters.listingType ?? "",
  minPrice: filters.minPrice !== undefined ? String(filters.minPrice) : "",
  maxPrice: filters.maxPrice !== undefined ? String(filters.maxPrice) : "",
  minArea: filters.minArea !== undefined ? String(filters.minArea) : "",
  maxArea: filters.maxArea !== undefined ? String(filters.maxArea) : "",
  bedrooms: filters.bedrooms !== undefined ? String(filters.bedrooms) : "",
  bathrooms: filters.bathrooms !== undefined ? String(filters.bathrooms) : "",
  amenities: filters.amenities ? filters.amenities.join(", ") : "",
});

export const createEmptyFilterDraft = (): PropertyFilterDraft => ({
  search: "",
  location: "",
  city: "",
  state: "",
  postalCode: "",
  propertyType: "",
  listingType: "",
  minPrice: "",
  maxPrice: "",
  minArea: "",
  maxArea: "",
  bedrooms: "",
  bathrooms: "",
  amenities: "",
});

export const validatePropertyFilterDraft = (
  draft: PropertyFilterDraft
): PropertyFilterErrors => {
  const errors: PropertyFilterErrors = {};

  if (collapseWhitespace(draft.search).length > MAX_SEARCH_LENGTH) {
    errors.search = `Search cannot exceed ${MAX_SEARCH_LENGTH} characters.`;
  }
  if (collapseWhitespace(draft.location).length > MAX_LOCATION_FILTER_LENGTH) {
    errors.location = `Location cannot exceed ${MAX_LOCATION_FILTER_LENGTH} characters.`;
  }
  if (collapseWhitespace(draft.city).length > MAX_LOCATION_FILTER_LENGTH) {
    errors.city = `City cannot exceed ${MAX_LOCATION_FILTER_LENGTH} characters.`;
  }
  if (collapseWhitespace(draft.state).length > MAX_LOCATION_FILTER_LENGTH) {
    errors.state = `State cannot exceed ${MAX_LOCATION_FILTER_LENGTH} characters.`;
  }

  const trimmedPostal = collapseWhitespace(draft.postalCode);
  if (trimmedPostal.length > MAX_POSTAL_CODE_LENGTH) {
    errors.postalCode = `Postal code cannot exceed ${MAX_POSTAL_CODE_LENGTH} characters.`;
  } else if (
    trimmedPostal.length > 0 &&
    !POSTAL_CODE_FILTER_REGEX.test(trimmedPostal)
  ) {
    errors.postalCode =
      "Use only letters, numbers, spaces, and hyphens for postal code.";
  }

  const minPriceTrimmed = draft.minPrice.trim();
  const maxPriceTrimmed = draft.maxPrice.trim();
  const minPriceNum =
    minPriceTrimmed.length > 0
      ? parseSanitizedNumber(minPriceTrimmed)
      : undefined;
  const maxPriceNum =
    maxPriceTrimmed.length > 0
      ? parseSanitizedNumber(maxPriceTrimmed)
      : undefined;

  if (minPriceTrimmed.length > 0 && minPriceNum === undefined) {
    errors.minPrice = "Enter a valid non-negative number.";
  }
  if (maxPriceTrimmed.length > 0 && maxPriceNum === undefined) {
    errors.maxPrice = "Enter a valid non-negative number.";
  }
  if (
    minPriceNum !== undefined &&
    maxPriceNum !== undefined &&
    minPriceNum > maxPriceNum
  ) {
    errors.minPrice = "Minimum price cannot exceed maximum price.";
  }

  const minAreaTrimmed = draft.minArea.trim();
  const maxAreaTrimmed = draft.maxArea.trim();
  const minAreaNum =
    minAreaTrimmed.length > 0 ? parseSanitizedNumber(minAreaTrimmed) : undefined;
  const maxAreaNum =
    maxAreaTrimmed.length > 0 ? parseSanitizedNumber(maxAreaTrimmed) : undefined;

  if (minAreaTrimmed.length > 0 && minAreaNum === undefined) {
    errors.minArea = "Enter a valid non-negative number.";
  }
  if (maxAreaTrimmed.length > 0 && maxAreaNum === undefined) {
    errors.maxArea = "Enter a valid non-negative number.";
  }
  if (
    minAreaNum !== undefined &&
    maxAreaNum !== undefined &&
    minAreaNum > maxAreaNum
  ) {
    errors.minArea = "Minimum area cannot exceed maximum area.";
  }

  const bedroomsTrimmed = draft.bedrooms.trim();
  if (
    bedroomsTrimmed.length > 0 &&
    parseSanitizedNumber(bedroomsTrimmed, {
      integerOnly: true,
      min: 0,
      max: 100,
    }) === undefined
  ) {
    errors.bedrooms = "Bedrooms must be a whole number (0–100).";
  }

  const bathroomsTrimmed = draft.bathrooms.trim();
  if (
    bathroomsTrimmed.length > 0 &&
    parseSanitizedNumber(bathroomsTrimmed, {
      integerOnly: false,
      min: 0,
      max: 100,
    }) === undefined
  ) {
    errors.bathrooms = "Bathrooms must be a non-negative number (0–100).";
  }

  const parsedAmenities = parseAmenitiesList(draft.amenities);
  if (parsedAmenities.error) {
    errors.amenities = parsedAmenities.error;
  }

  return errors;
};

export const draftToPropertyFilters = (
  draft: PropertyFilterDraft,
  options: { sort?: PropertySortOption; limit?: number } = {}
): PropertyFilters => {
  const search = parseSanitizedText(draft.search, MAX_SEARCH_LENGTH);
  const location = parseSanitizedText(draft.location, MAX_LOCATION_FILTER_LENGTH);
  const city = parseSanitizedText(draft.city, MAX_LOCATION_FILTER_LENGTH);
  const state = parseSanitizedText(draft.state, MAX_LOCATION_FILTER_LENGTH);
  const postalCode = parseSanitizedText(
    draft.postalCode,
    MAX_POSTAL_CODE_LENGTH
  );

  const minPrice = parseSanitizedNumber(draft.minPrice);
  const maxPrice = parseSanitizedNumber(draft.maxPrice);
  const minArea = parseSanitizedNumber(draft.minArea);
  const maxArea = parseSanitizedNumber(draft.maxArea);
  const bedrooms = parseSanitizedNumber(draft.bedrooms, {
    integerOnly: true,
    min: 0,
    max: 100,
  });
  const bathrooms = parseSanitizedNumber(draft.bathrooms, {
    integerOnly: false,
    min: 0,
    max: 100,
  });
  const { items: amenities } = parseAmenitiesList(draft.amenities);

  return {
    ...(search ? { search } : {}),
    ...(location ? { location } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(postalCode ? { postalCode } : {}),
    ...(draft.propertyType ? { propertyType: draft.propertyType } : {}),
    ...(draft.listingType ? { listingType: draft.listingType } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(minArea !== undefined ? { minArea } : {}),
    ...(maxArea !== undefined ? { maxArea } : {}),
    ...(bedrooms !== undefined ? { bedrooms } : {}),
    ...(bathrooms !== undefined ? { bathrooms } : {}),
    ...(amenities.length > 0 ? { amenities } : {}),
    sort: options.sort ?? "newest",
    page: DEFAULT_PROPERTY_PAGE,
    limit: options.limit ?? DEFAULT_PROPERTY_LIMIT,
  };
};

export const getActiveFilterChips = (
  filters: PropertyFilters
): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = [];

  if (filters.listingType) {
    chips.push({
      key: "listingType",
      label: formatListingTypeLabel(filters.listingType),
    });
  }
  if (filters.propertyType) {
    chips.push({
      key: "propertyType",
      label: formatPropertyTypeLabel(filters.propertyType),
    });
  }
  if (filters.search) {
    chips.push({
      key: "search",
      label: `Keyword: ${filters.search}`,
    });
  }
  if (filters.location) {
    chips.push({
      key: "location",
      label: `Location: ${filters.location}`,
    });
  }
  if (filters.city) {
    chips.push({
      key: "city",
      label: `City: ${filters.city}`,
    });
  }
  if (filters.state) {
    chips.push({
      key: "state",
      label: `State: ${filters.state}`,
    });
  }
  if (filters.postalCode) {
    chips.push({
      key: "postalCode",
      label: `Postal: ${filters.postalCode}`,
    });
  }
  if (filters.minPrice !== undefined) {
    chips.push({
      key: "minPrice",
      label: `Min: ${formatPropertyPrice(filters.minPrice)}`,
    });
  }
  if (filters.maxPrice !== undefined) {
    chips.push({
      key: "maxPrice",
      label: `Max: ${formatPropertyPrice(filters.maxPrice)}`,
    });
  }
  if (filters.minArea !== undefined) {
    chips.push({
      key: "minArea",
      label: `Min Area: ${filters.minArea.toLocaleString("en-IN")} sq ft`,
    });
  }
  if (filters.maxArea !== undefined) {
    chips.push({
      key: "maxArea",
      label: `Max Area: ${filters.maxArea.toLocaleString("en-IN")} sq ft`,
    });
  }
  if (filters.bedrooms !== undefined) {
    chips.push({
      key: "bedrooms",
      label: `${filters.bedrooms}+ Bedrooms`,
    });
  }
  if (filters.bathrooms !== undefined) {
    chips.push({
      key: "bathrooms",
      label: `${filters.bathrooms}+ Bathrooms`,
    });
  }
  if (filters.amenities && filters.amenities.length > 0) {
    for (const amenity of filters.amenities) {
      chips.push({
        key: "amenities",
        value: amenity,
        label: `Amenity: ${amenity}`,
      });
    }
  }

  return chips;
};

export const parseOwnerPropertyFiltersFromSearchParams = (
  searchParams: URLSearchParams
): OwnerPropertyFilters => {
  const search = parseSanitizedText(
    searchParams.get("search"),
    MAX_SEARCH_LENGTH
  );
  const propertyType = parseSanitizedEnum(
    searchParams.get("propertyType"),
    PROPERTY_TYPES
  );
  const listingType = parseSanitizedEnum(
    searchParams.get("listingType"),
    LISTING_TYPES
  );
  const status = parseSanitizedEnum(
    searchParams.get("status"),
    PROPERTY_STATUSES
  );
  const sort =
    parseSanitizedEnum(searchParams.get("sort"), PROPERTY_SORT_OPTIONS) ??
    "newest";
  const limit =
    parseSanitizedNumber(searchParams.get("limit"), {
      integerOnly: true,
      min: 1,
      max: MAX_PROPERTY_LIMIT,
    }) ?? DEFAULT_PROPERTY_LIMIT;

  let page =
    parseSanitizedNumber(searchParams.get("page"), {
      integerOnly: true,
      min: 1,
      max: MAX_PROPERTY_PAGE,
    }) ?? DEFAULT_PROPERTY_PAGE;

  if ((page - 1) * limit > MAX_PROPERTY_SKIP) {
    page = DEFAULT_PROPERTY_PAGE;
  }

  return {
    ...(search ? { search } : {}),
    ...(propertyType ? { propertyType } : {}),
    ...(listingType ? { listingType } : {}),
    ...(status ? { status } : {}),
    sort,
    page,
    limit,
  };
};

export const buildSearchParamsFromOwnerFilters = (
  filters: OwnerPropertyFilters
): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.propertyType) params.set("propertyType", filters.propertyType);
  if (filters.listingType) params.set("listingType", filters.listingType);
  if (filters.status) params.set("status", filters.status);
  if (filters.sort && filters.sort !== "newest") {
    params.set("sort", filters.sort);
  }
  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.limit && filters.limit !== DEFAULT_PROPERTY_LIMIT) {
    params.set("limit", String(filters.limit));
  }

  return params;
};
