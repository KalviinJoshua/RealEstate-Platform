import type {
  AppointmentDashboardResponse,
  AppointmentDetailResponse,
  AppointmentListResponse,
  AppointmentMutationResponse,
  CancelAppointmentPayload,
  CreateAppointmentPayload,
  IncomingAppointmentsFilters,
  MyAppointmentsFilters,
  RescheduleAppointmentPayload,
  UpdateAppointmentStatusPayload,
} from "../types/appointment.ts";
import { api } from "./api.ts";

const buildAppointmentQueryParams = (
  filters?: MyAppointmentsFilters | IncomingAppointmentsFilters
): Record<string, string | number> => {
  if (!filters) {
    return {};
  }

  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) {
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

export interface AppointmentRequestOptions {
  signal?: AbortSignal;
}

export const appointmentService = {
  async createAppointment(
    payload: CreateAppointmentPayload
  ): Promise<AppointmentMutationResponse> {
    const response = await api.post<AppointmentMutationResponse>(
      "/appointments",
      payload
    );
    return response.data;
  },

  async getMyAppointments(
    filters?: MyAppointmentsFilters,
    options?: AppointmentRequestOptions
  ): Promise<AppointmentListResponse> {
    const response = await api.get<AppointmentListResponse>(
      "/appointments/my-appointments",
      {
        params: buildAppointmentQueryParams(filters),
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getIncomingAppointments(
    filters?: IncomingAppointmentsFilters,
    options?: AppointmentRequestOptions
  ): Promise<AppointmentListResponse> {
    const response = await api.get<AppointmentListResponse>(
      "/appointments/incoming",
      {
        params: buildAppointmentQueryParams(filters),
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getDashboardStats(
    options?: AppointmentRequestOptions
  ): Promise<AppointmentDashboardResponse> {
    const response = await api.get<AppointmentDashboardResponse>(
      "/appointments/dashboard",
      {
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async getAppointmentById(
    appointmentId: string,
    options?: AppointmentRequestOptions
  ): Promise<AppointmentDetailResponse> {
    const response = await api.get<AppointmentDetailResponse>(
      `/appointments/${encodeURIComponent(appointmentId)}`,
      {
        signal: options?.signal,
      }
    );
    return response.data;
  },

  async updateAppointmentStatus(
    appointmentId: string,
    payload: UpdateAppointmentStatusPayload
  ): Promise<AppointmentMutationResponse> {
    const response = await api.patch<AppointmentMutationResponse>(
      `/appointments/${encodeURIComponent(appointmentId)}/status`,
      payload
    );
    return response.data;
  },

  async cancelAppointment(
    appointmentId: string,
    payload: CancelAppointmentPayload
  ): Promise<AppointmentMutationResponse> {
    const response = await api.patch<AppointmentMutationResponse>(
      `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
      payload
    );
    return response.data;
  },

  async rescheduleAppointment(
    appointmentId: string,
    payload: RescheduleAppointmentPayload
  ): Promise<AppointmentMutationResponse> {
    const response = await api.patch<AppointmentMutationResponse>(
      `/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
      payload
    );
    return response.data;
  },
};
