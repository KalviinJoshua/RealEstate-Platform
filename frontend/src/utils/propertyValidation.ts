import { normalizeApiError } from "../services/api.ts";
import {
  LISTING_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type CreatePropertyPayload,
  type ListingType,
  type Property,
  type PropertyStatus,
  type PropertyType,
  type UpdatePropertyPayload,
} from "../types/property.ts";

export const MIN_PROPERTY_TITLE_LENGTH = 3;
export const MAX_PROPERTY_TITLE_LENGTH = 150;
export const MIN_PROPERTY_DESCRIPTION_LENGTH = 10;
export const MAX_PROPERTY_DESCRIPTION_LENGTH = 5000;
export const MIN_ADDRESS_LENGTH = 3;
export const MAX_ADDRESS_LENGTH = 200;
export const MIN_CITY_LENGTH = 2;
export const MAX_CITY_LENGTH = 100;
export const MIN_STATE_LENGTH = 2;
export const MAX_STATE_LENGTH = 100;
export const MIN_POSTAL_CODE_LENGTH = 3;
export const MAX_POSTAL_CODE_LENGTH = 12;
export const POSTAL_CODE_REGEX = /^[A-Za-z0-9\s-]{3,12}$/;

export const MIN_PROPERTY_PRICE = 0;
export const MIN_PROPERTY_AREA = 1;
export const MIN_ROOMS = 0;
export const MAX_ROOMS = 100;

export const MAX_PROPERTY_AMENITIES = 50;
export const MAX_AMENITY_ITEM_LENGTH = 60;

export const MAX_PROPERTY_IMAGES = 4;
export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export interface PropertyFormValues {
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: string;
  area: string;
  bedrooms: string;
  bathrooms: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  amenities: string[];
  status: PropertyStatus;
}

export interface PropertyFormErrors {
  title?: string;
  description?: string;
  propertyType?: string;
  listingType?: string;
  price?: string;
  area?: string;
  bedrooms?: string;
  bathrooms?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  amenities?: string;
  status?: string;
}

export const createEmptyPropertyFormValues = (): PropertyFormValues => ({
  title: "",
  description: "",
  propertyType: "apartment",
  listingType: "sale",
  price: "",
  area: "",
  bedrooms: "",
  bathrooms: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  amenities: [],
  status: "available",
});

export const propertyToFormValues = (
  property: Property
): PropertyFormValues => ({
  title: property.title,
  description: property.description,
  propertyType: property.propertyType,
  listingType: property.listingType,
  price: String(property.price),
  area: String(property.area),
  bedrooms:
    typeof property.bedrooms === "number" ? String(property.bedrooms) : "",
  bathrooms:
    typeof property.bathrooms === "number" ? String(property.bathrooms) : "",
  address: property.location.address,
  city: property.location.city,
  state: property.location.state,
  postalCode: property.location.postalCode,
  amenities: [...property.amenities],
  status: property.status,
});

const parseStrictFiniteNumber = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
};

export const validateAmenityEntry = (
  rawValue: string,
  existingAmenities: string[]
): { normalized?: string; error?: string } => {
  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    return { error: "Enter an amenity name before adding." };
  }
  if (trimmed.length > MAX_AMENITY_ITEM_LENGTH) {
    return {
      error: `Each amenity must not exceed ${MAX_AMENITY_ITEM_LENGTH} characters.`,
    };
  }
  if (existingAmenities.length >= MAX_PROPERTY_AMENITIES) {
    return {
      error: `You can add at most ${MAX_PROPERTY_AMENITIES} amenities.`,
    };
  }
  const lower = trimmed.toLowerCase();
  if (existingAmenities.some((item) => item.trim().toLowerCase() === lower)) {
    return { error: "This amenity has already been added." };
  }
  return { normalized: trimmed };
};

export const validatePropertyFormValues = (
  values: PropertyFormValues,
  options: {
    mode: "create" | "edit";
    hadBedrooms?: boolean;
    hadBathrooms?: boolean;
  }
): PropertyFormErrors => {
  const errors: PropertyFormErrors = {};

  const title = values.title.trim();
  if (
    title.length < MIN_PROPERTY_TITLE_LENGTH ||
    title.length > MAX_PROPERTY_TITLE_LENGTH
  ) {
    errors.title = `Title must be between ${MIN_PROPERTY_TITLE_LENGTH} and ${MAX_PROPERTY_TITLE_LENGTH} characters.`;
  }

  const description = values.description.trim();
  if (
    description.length < MIN_PROPERTY_DESCRIPTION_LENGTH ||
    description.length > MAX_PROPERTY_DESCRIPTION_LENGTH
  ) {
    errors.description = `Description must be between ${MIN_PROPERTY_DESCRIPTION_LENGTH} and ${MAX_PROPERTY_DESCRIPTION_LENGTH} characters.`;
  }

  if (!PROPERTY_TYPES.includes(values.propertyType)) {
    errors.propertyType = "Please select a valid property type.";
  }

  if (!LISTING_TYPES.includes(values.listingType)) {
    errors.listingType = "Please select a valid listing type.";
  }

  const priceTrimmed = values.price.trim();
  const parsedPrice = parseStrictFiniteNumber(priceTrimmed);
  if (priceTrimmed.length === 0 || parsedPrice === null) {
    errors.price = "Enter a valid price in INR.";
  } else if (parsedPrice < MIN_PROPERTY_PRICE) {
    errors.price = "Price cannot be negative.";
  }

  const areaTrimmed = values.area.trim();
  const parsedArea = parseStrictFiniteNumber(areaTrimmed);
  if (areaTrimmed.length === 0 || parsedArea === null) {
    errors.area = "Enter a valid area in square feet.";
  } else if (parsedArea < MIN_PROPERTY_AREA) {
    errors.area = `Area must be at least ${MIN_PROPERTY_AREA} sq ft.`;
  }

  const bedroomsTrimmed = values.bedrooms.trim();
  if (bedroomsTrimmed.length === 0) {
    if (options.mode === "edit" && options.hadBedrooms) {
      errors.bedrooms =
        "Bedrooms cannot be cleared once set (enter 0 if none).";
    }
  } else {
    const parsedBedrooms = parseStrictFiniteNumber(bedroomsTrimmed);
    if (
      parsedBedrooms === null ||
      !Number.isInteger(parsedBedrooms) ||
      parsedBedrooms < MIN_ROOMS ||
      parsedBedrooms > MAX_ROOMS
    ) {
      errors.bedrooms = `Bedrooms must be a whole number between ${MIN_ROOMS} and ${MAX_ROOMS}.`;
    }
  }

  const bathroomsTrimmed = values.bathrooms.trim();
  if (bathroomsTrimmed.length === 0) {
    if (options.mode === "edit" && options.hadBathrooms) {
      errors.bathrooms =
        "Bathrooms cannot be cleared once set (enter 0 if none).";
    }
  } else {
    const parsedBathrooms = parseStrictFiniteNumber(bathroomsTrimmed);
    if (
      parsedBathrooms === null ||
      parsedBathrooms < MIN_ROOMS ||
      parsedBathrooms > MAX_ROOMS
    ) {
      errors.bathrooms = `Bathrooms must be a number between ${MIN_ROOMS} and ${MAX_ROOMS}.`;
    }
  }

  const address = values.address.trim();
  if (address.length < MIN_ADDRESS_LENGTH || address.length > MAX_ADDRESS_LENGTH) {
    errors.address = `Street address must be between ${MIN_ADDRESS_LENGTH} and ${MAX_ADDRESS_LENGTH} characters.`;
  }

  const city = values.city.trim();
  if (city.length < MIN_CITY_LENGTH || city.length > MAX_CITY_LENGTH) {
    errors.city = `City must be between ${MIN_CITY_LENGTH} and ${MAX_CITY_LENGTH} characters.`;
  }

  const state = values.state.trim();
  if (state.length < MIN_STATE_LENGTH || state.length > MAX_STATE_LENGTH) {
    errors.state = `State must be between ${MIN_STATE_LENGTH} and ${MAX_STATE_LENGTH} characters.`;
  }

  const postalCode = values.postalCode.trim();
  if (
    postalCode.length < MIN_POSTAL_CODE_LENGTH ||
    postalCode.length > MAX_POSTAL_CODE_LENGTH ||
    !POSTAL_CODE_REGEX.test(postalCode)
  ) {
    errors.postalCode =
      "Postal code must be 3–12 characters (letters, numbers, spaces, hyphens).";
  }

  if (values.amenities.length > MAX_PROPERTY_AMENITIES) {
    errors.amenities = `Amenities can include at most ${MAX_PROPERTY_AMENITIES} entries.`;
  } else if (
    values.amenities.some(
      (item) =>
        item.trim().length === 0 || item.trim().length > MAX_AMENITY_ITEM_LENGTH
    )
  ) {
    errors.amenities = `Each amenity must be 1–${MAX_AMENITY_ITEM_LENGTH} characters.`;
  }

  if (options.mode === "edit" && !PROPERTY_STATUSES.includes(values.status)) {
    errors.status = "Please select a valid property status.";
  }

  return errors;
};

export const buildCreatePropertyPayload = (
  values: PropertyFormValues
): CreatePropertyPayload => {
  const bedrooms = parseStrictFiniteNumber(values.bedrooms);
  const bathrooms = parseStrictFiniteNumber(values.bathrooms);
  const amenities = values.amenities
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    propertyType: values.propertyType,
    listingType: values.listingType,
    price: Number(values.price.trim()),
    area: Number(values.area.trim()),
    location: {
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
    },
    ...(bedrooms !== null ? { bedrooms } : {}),
    ...(bathrooms !== null ? { bathrooms } : {}),
    ...(amenities.length > 0 ? { amenities } : {}),
  };
};

const areStringArraysEqual = (a: string[], b: string[]): boolean => {
  if (a.length !== b.length) return false;
  return a.every((val, index) => val === b[index]);
};

export const buildUpdatePropertyPayload = (
  values: PropertyFormValues,
  initial: Property
): UpdatePropertyPayload | null => {
  const payload: UpdatePropertyPayload = {};

  const title = values.title.trim();
  if (title !== initial.title) {
    payload.title = title;
  }

  const description = values.description.trim();
  if (description !== initial.description) {
    payload.description = description;
  }

  if (values.propertyType !== initial.propertyType) {
    payload.propertyType = values.propertyType;
  }

  if (values.listingType !== initial.listingType) {
    payload.listingType = values.listingType;
  }

  const price = Number(values.price.trim());
  if (price !== initial.price) {
    payload.price = price;
  }

  const area = Number(values.area.trim());
  if (area !== initial.area) {
    payload.area = area;
  }

  const bedrooms = parseStrictFiniteNumber(values.bedrooms);
  if (bedrooms !== null && bedrooms !== initial.bedrooms) {
    payload.bedrooms = bedrooms;
  }

  const bathrooms = parseStrictFiniteNumber(values.bathrooms);
  if (bathrooms !== null && bathrooms !== initial.bathrooms) {
    payload.bathrooms = bathrooms;
  }

  const locationPatch: NonNullable<UpdatePropertyPayload["location"]> = {};
  const address = values.address.trim();
  const city = values.city.trim();
  const state = values.state.trim();
  const postalCode = values.postalCode.trim();

  if (address !== initial.location.address) locationPatch.address = address;
  if (city !== initial.location.city) locationPatch.city = city;
  if (state !== initial.location.state) locationPatch.state = state;
  if (postalCode !== initial.location.postalCode) {
    locationPatch.postalCode = postalCode;
  }
  if (Object.keys(locationPatch).length > 0) {
    payload.location = locationPatch;
  }

  const cleanedAmenities = values.amenities
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (!areStringArraysEqual(cleanedAmenities, initial.amenities)) {
    payload.amenities = cleanedAmenities;
  }

  if (values.status !== initial.status) {
    payload.status = values.status;
  }

  return Object.keys(payload).length > 0 ? payload : null;
};

export interface ImageSelectionValidationResult {
  accepted: File[];
  errors: string[];
}

export const validateSelectedImageFiles = (
  incomingFiles: File[],
  existingCount: number,
  currentPendingFiles: File[]
): ImageSelectionValidationResult => {
  const errors: string[] = [];
  const accepted: File[] = [];

  const remainingCapacity = Math.max(
    0,
    MAX_PROPERTY_IMAGES - existingCount - currentPendingFiles.length
  );

  if (remainingCapacity === 0) {
    return {
      accepted: [],
      errors: [
        `Maximum of ${MAX_PROPERTY_IMAGES} images reached. Remove an image to add another.`,
      ],
    };
  }

  const existingSignatures = new Set(
    currentPendingFiles.map(
      (file) => `${file.name}:${file.size}:${file.lastModified}`
    )
  );

  for (const file of incomingFiles) {
    if (accepted.length >= remainingCapacity) {
      errors.push(
        `Only ${remainingCapacity} more image${remainingCapacity === 1 ? "" : "s"} can be selected (max ${MAX_PROPERTY_IMAGES} total).`
      );
      break;
    }

    if (file.size === 0) {
      errors.push(`"${file.name}" is empty and cannot be uploaded.`);
      continue;
    }

    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      errors.push(
        `"${file.name}" is not a supported format. Only JPEG, PNG, and WebP are allowed.`
      );
      continue;
    }

    if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      errors.push(`"${file.name}" exceeds the 5 MB per-image limit.`);
      continue;
    }

    const signature = `${file.name}:${file.size}:${file.lastModified}`;
    if (existingSignatures.has(signature)) {
      errors.push(`"${file.name}" is already selected.`);
      continue;
    }

    existingSignatures.add(signature);
    accepted.push(file);
  }

  return { accepted, errors };
};

export interface ParsedPropertyMutationError {
  message: string;
  isTimeout: boolean;
  isConflict: boolean;
  isUnauthorized: boolean;
  isForbidden: boolean;
  isNotFound: boolean;
}

export const parsePropertyMutationError = (
  error: unknown,
  options: { fallback: string; timeoutMessage?: string }
): ParsedPropertyMutationError => {
  const normalized = normalizeApiError(error);

  if (normalized.isTimeout) {
    return {
      message:
        options.timeoutMessage ??
        "The request timed out, so the outcome is uncertain. Please refresh to confirm the current server state before retrying.",
      isTimeout: true,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.isNetworkError) {
    return {
      message:
        "Unable to reach the server. Please check your connection and try again.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.status === 401) {
    return {
      message: "Your session has expired. Please sign in again.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: true,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.status === 403) {
    return {
      message:
        normalized.message ||
        "You do not have permission to perform this action.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: true,
      isNotFound: false,
    };
  }

  if (normalized.status === 404) {
    return {
      message:
        normalized.message || "The requested property or image was not found.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: true,
    };
  }

  if (normalized.status === 409) {
    return {
      message:
        normalized.message ||
        "The property changed concurrently. Please refresh and try again.",
      isTimeout: false,
      isConflict: true,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.status === 413) {
    return {
      message:
        normalized.message || "Uploaded image exceeds the 5 MB size limit.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.status === 429) {
    return {
      message:
        normalized.message ||
        "Too many requests submitted recently. Please wait and try again.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  if (normalized.status >= 500) {
    return {
      message:
        "A server error occurred while saving changes. Please try again shortly.",
      isTimeout: false,
      isConflict: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
    };
  }

  return {
    message: normalized.message || options.fallback,
    isTimeout: false,
    isConflict: false,
    isUnauthorized: false,
    isForbidden: false,
    isNotFound: false,
  };
};
