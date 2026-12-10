import {
  LISTING_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type ListingType,
  type Property,
  type PropertyLocation,
  type PropertySortOption,
  type PropertySortOptionMetadata,
  type PropertyStatus,
  type PropertyType,
} from "../types/property.ts";
import { normalizeApiError } from "../services/api.ts";

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const croreNumberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: "Apartment",
  house: "House",
  villa: "Villa",
  land: "Land",
  commercial: "Commercial",
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: "For Sale",
  rent: "For Rent",
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  available: "Available",
  sold: "Sold",
  rented: "Rented",
  inactive: "Unavailable",
};

const MONGO_OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const isValidMongoObjectId = (
  value: string | undefined | null
): value is string => {
  return typeof value === "string" && MONGO_OBJECT_ID_REGEX.test(value.trim());
};

export const DEFAULT_SORT_OPTION_METADATA: readonly PropertySortOptionMetadata[] =
  [
    { value: "newest", label: "Newest First" },
    { value: "oldest", label: "Oldest First" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
    { value: "area_asc", label: "Area: Small to Large" },
    { value: "area_desc", label: "Area: Large to Small" },
  ];

const ONE_CRORE = 10_000_000;

/**
 * Formats a property price using INR and Indian numbering conventions.
 * Values >= 1 Crore are presented in compact Cr notation (e.g., ₹1.25 Cr);
 * smaller values use full Indian grouping (e.g., ₹45,00,000 or ₹25,000).
 */
export const formatPropertyPrice = (price: number): string => {
  if (!Number.isFinite(price) || price < 0) {
    return "Price unavailable";
  }

  if (price >= ONE_CRORE) {
    const crores = price / ONE_CRORE;
    return `₹${croreNumberFormatter.format(crores)} Cr`;
  }

  return inrWholeFormatter.format(price);
};

export const formatExactPriceINR = (price: number): string => {
  if (!Number.isFinite(price) || price < 0) {
    return "Price unavailable";
  }
  return inrWholeFormatter.format(price);
};

export const formatPropertyTypeLabel = (propertyType: PropertyType): string => {
  if (PROPERTY_TYPES.includes(propertyType)) {
    return PROPERTY_TYPE_LABELS[propertyType];
  }
  return "Property";
};

export const formatListingTypeLabel = (listingType: ListingType): string => {
  if (LISTING_TYPES.includes(listingType)) {
    return LISTING_TYPE_LABELS[listingType];
  }
  return "Listing";
};

export const formatPropertyLocation = (
  location?: Partial<PropertyLocation> | null
): string => {
  if (!location) {
    return "Location unavailable";
  }

  const parts = [location.city?.trim(), location.state?.trim()].filter(
    (part): part is string => Boolean(part && part.length > 0)
  );

  if (parts.length > 0) {
    return parts.join(", ");
  }

  if (location.address?.trim()) {
    return location.address.trim();
  }

  return "Location unavailable";
};

export const formatPropertyArea = (area: number): string => {
  if (!Number.isFinite(area) || area <= 0) {
    return "Area N/A";
  }
  return `${indianNumberFormatter.format(area)} sq ft`;
};

export const getPropertyOwnerName = (property: Property): string | null => {
  if (
    typeof property.owner === "object" &&
    property.owner !== null &&
    "fullName" in property.owner &&
    typeof property.owner.fullName === "string"
  ) {
    const trimmed = property.owner.fullName.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
};

export const getPropertyOwnerId = (property: Property): string | null => {
  if (typeof property.owner === "string") {
    const trimmed = property.owner.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (
    typeof property.owner === "object" &&
    property.owner !== null &&
    "_id" in property.owner &&
    typeof property.owner._id === "string"
  ) {
    const trimmed = property.owner._id.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
};

export const formatPropertyStatusLabel = (status: PropertyStatus): string => {
  if (PROPERTY_STATUSES.includes(status)) {
    return PROPERTY_STATUS_LABELS[status];
  }
  return "Unknown";
};

export const formatFullAddress = (
  location?: Partial<PropertyLocation> | null
): string => {
  if (!location) {
    return "Address unavailable";
  }

  const address = location.address?.trim();
  const city = location.city?.trim();
  const state = location.state?.trim();
  const postalCode = location.postalCode?.trim();

  const cityState = [city, state].filter(Boolean).join(", ");
  const cityStatePostal = [cityState, postalCode].filter(Boolean).join(" ");
  const parts = [address, cityStatePostal].filter(Boolean);

  return parts.length > 0 ? parts.join(", ") : "Address unavailable";
};

export const getSafeImageUrl = (rawUrl?: string | null): string | null => {
  if (typeof rawUrl !== "string") {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
};

export const getSortLabel = (sort: PropertySortOption): string => {
  return (
    DEFAULT_SORT_OPTION_METADATA.find((item) => item.value === sort)?.label ??
    "Newest First"
  );
};

export const getSafePropertyApiErrorMessage = (
  error: unknown,
  fallback = "Unable to load properties right now. Please try again."
): string => {
  const normalized = normalizeApiError(error);
  if (normalized.isTimeout) {
    return "The request timed out while loading properties. Please try again.";
  }
  if (normalized.isNetworkError) {
    return "Unable to reach the property server. Please check your connection.";
  }
  if (normalized.status >= 500) {
    return "Our servers encountered an issue loading properties. Please try again shortly.";
  }
  return normalized.message || fallback;
};
