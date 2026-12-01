import type { Pagination } from "./api.ts";

export const PROPERTY_TYPES = [
  "apartment",
  "house",
  "villa",
  "land",
  "commercial",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const LISTING_TYPES = ["sale", "rent"] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const PROPERTY_STATUSES = [
  "available",
  "sold",
  "rented",
  "inactive",
] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PROPERTY_SORT_OPTIONS = [
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "area_asc",
  "area_desc",
] as const;
export type PropertySortOption = (typeof PROPERTY_SORT_OPTIONS)[number];

export interface PropertyLocation {
  address: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface PropertyImage {
  url: string;
  fileId: string;
}

export interface PropertyOwnerSummary {
  _id: string;
  fullName: string;
}

export interface Property {
  _id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: number;
  location: PropertyLocation;
  area: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities: string[];
  images: PropertyImage[];
  owner?: string | PropertyOwnerSummary | null;
  status: PropertyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyFilters {
  search?: string;
  location?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  propertyType?: PropertyType;
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  sort?: PropertySortOption;
  page?: number;
  limit?: number;
}

export interface OwnerPropertyFilters {
  search?: string;
  propertyType?: PropertyType;
  listingType?: ListingType;
  status?: PropertyStatus;
  sort?: PropertySortOption;
  page?: number;
  limit?: number;
}

export interface PropertySortOptionMetadata {
  value: PropertySortOption;
  label: string;
}

export interface PropertyFilterMetadata {
  propertyTypes: PropertyType[];
  listingTypes: ListingType[];
  cities: string[];
  states: string[];
  priceRange: {
    min: number | null;
    max: number | null;
  };
  areaRange: {
    min: number | null;
    max: number | null;
  };
  sortOptions: PropertySortOptionMetadata[];
}

export interface CreatePropertyPayload {
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: number;
  location: PropertyLocation;
  area: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  status?: "available";
}

export interface UpdatePropertyPayload {
  title?: string;
  description?: string;
  propertyType?: PropertyType;
  listingType?: ListingType;
  price?: number;
  location?: Partial<PropertyLocation>;
  area?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  status?: PropertyStatus;
}

export interface PropertyListResponse {
  success: true;
  properties: Property[];
  pagination: Pagination;
}

export interface PropertyDetailResponse {
  success: true;
  property: Property;
}

export interface PropertyMutationResponse {
  success: true;
  message: string;
  property: Property;
}

export interface PropertyImagesResponse {
  success: true;
  message: string;
  images: PropertyImage[];
  property: Property;
}

export interface PropertyReorderResponse {
  success: true;
  message: string;
  images: PropertyImage[];
}

export interface PropertyFilterMetadataResponse {
  success: true;
  filters: PropertyFilterMetadata;
}
