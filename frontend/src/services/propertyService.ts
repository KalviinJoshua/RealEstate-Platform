import type {
  CreatePropertyPayload,
  OwnerPropertyFilters,
  PropertyDetailResponse,
  PropertyFilterMetadataResponse,
  PropertyFilters,
  PropertyImagesResponse,
  PropertyListResponse,
  PropertyMutationResponse,
  PropertyReorderResponse,
  UpdatePropertyPayload,
} from "../types/property.ts";
import { api } from "./api.ts";

const buildPropertyQueryParams = (
  filters?: PropertyFilters | OwnerPropertyFilters
): Record<string, string | number> => {
  if (!filters) {
    return {};
  }

  const params: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) {
      continue;
    }

    if (key === "amenities" && Array.isArray(value)) {
      const cleaned = value
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
      if (cleaned.length > 0) {
        params.amenities = cleaned.join(",");
      }
      continue;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        params[key] = trimmed;
      }
      continue;
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      params[key] = value;
    }
  }

  return params;
};

export interface PropertyRequestOptions {
  signal?: AbortSignal;
}

export const propertyService = {
  async getProperties(
    filters?: PropertyFilters,
    options?: PropertyRequestOptions
  ): Promise<PropertyListResponse> {
    const response = await api.get<PropertyListResponse>("/properties", {
      params: buildPropertyQueryParams(filters),
      signal: options?.signal,
    });
    return response.data;
  },

  async getPropertyFilters(
    options?: PropertyRequestOptions
  ): Promise<PropertyFilterMetadataResponse> {
    const response = await api.get<PropertyFilterMetadataResponse>(
      "/properties/filters",
      {
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getPropertyById(
    propertyId: string,
    options?: PropertyRequestOptions
  ): Promise<PropertyDetailResponse> {
    const response = await api.get<PropertyDetailResponse>(
      `/properties/${encodeURIComponent(propertyId)}`,
      {
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getMyProperties(
    filters?: OwnerPropertyFilters,
    options?: PropertyRequestOptions
  ): Promise<PropertyListResponse> {
    const response = await api.get<PropertyListResponse>(
      "/properties/my-properties",
      {
        params: buildPropertyQueryParams(filters),
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getMyPropertyById(
    propertyId: string,
    options?: PropertyRequestOptions
  ): Promise<PropertyDetailResponse> {
    const response = await api.get<PropertyDetailResponse>(
      `/properties/my-properties/${encodeURIComponent(propertyId)}`,
      {
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async createProperty(
    payload: CreatePropertyPayload
  ): Promise<PropertyMutationResponse> {
    const response = await api.post<PropertyMutationResponse>(
      "/properties",
      payload
    );
    return response.data;
  },

  async updateProperty(
    propertyId: string,
    payload: UpdatePropertyPayload
  ): Promise<PropertyMutationResponse> {
    const response = await api.patch<PropertyMutationResponse>(
      `/properties/${encodeURIComponent(propertyId)}`,
      payload
    );
    return response.data;
  },

  async deleteProperty(propertyId: string): Promise<PropertyMutationResponse> {
    const response = await api.delete<PropertyMutationResponse>(
      `/properties/${encodeURIComponent(propertyId)}`
    );
    return response.data;
  },

  async uploadPropertyImages(
    propertyId: string,
    files: File[]
  ): Promise<PropertyImagesResponse> {
    const formData = new FormData();
    for (const file of files) {
      formData.append("images", file);
    }

    const response = await api.post<PropertyImagesResponse>(
      `/properties/${encodeURIComponent(propertyId)}/images`,
      formData
    );
    return response.data;
  },

  async reorderPropertyImages(
    propertyId: string,
    fileIds: string[]
  ): Promise<PropertyReorderResponse> {
    const response = await api.patch<PropertyReorderResponse>(
      `/properties/${encodeURIComponent(propertyId)}/images/reorder`,
      { fileIds }
    );
    return response.data;
  },

  async deletePropertyImage(
    propertyId: string,
    fileId: string
  ): Promise<PropertyImagesResponse> {
    const response = await api.delete<PropertyImagesResponse>(
      `/properties/${encodeURIComponent(propertyId)}/images/${encodeURIComponent(fileId)}`
    );
    return response.data;
  },
};
