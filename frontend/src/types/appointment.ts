import type { Pagination } from "./api.ts";
import type {
  ListingType,
  PropertyImage,
  PropertyLocation,
  PropertyStatus,
  PropertyType,
} from "./property.ts";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface AppointmentPropertySummary {
  _id: string;
  title: string;
  location: PropertyLocation;
  propertyType: PropertyType;
  listingType: ListingType;
  price: number;
  images: PropertyImage[];
  status: PropertyStatus;
}

export interface AppointmentRequesterSummary {
  _id: string;
  fullName: string;
  email: string;
}

export interface Appointment {
  _id: string;
  property: string | AppointmentPropertySummary | null;
  user?: string | AppointmentRequesterSummary | null;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
  appointmentDate: string;
  message?: string;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentPayload {
  propertyId: string;
  visitorName: string;
  visitorEmail?: string;
  visitorPhone: string;
  appointmentDate: string;
  message?: string;
}

export interface UpdateAppointmentStatusPayload {
  status: Exclude<AppointmentStatus, "pending">;
  cancellationReason?: string;
}

export interface CancelAppointmentPayload {
  cancellationReason: string;
}

export interface RescheduleAppointmentPayload {
  appointmentDate: string;
}

export interface MyAppointmentsFilters {
  status?: AppointmentStatus;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface IncomingAppointmentsFilters extends MyAppointmentsFilters {
  propertyId?: string;
}

export interface AppointmentStatsSummary {
  total: number;
  pending: number;
  confirmed: number;
  cancelled: number;
  completed: number;
  upcoming: number;
}

export interface AppointmentDashboardStats {
  requested: AppointmentStatsSummary;
  incoming: AppointmentStatsSummary;
}

export interface AppointmentListResponse {
  success: true;
  appointments: Appointment[];
  pagination: Pagination;
}

export interface AppointmentDetailResponse {
  success: true;
  appointment: Appointment;
}

export interface AppointmentMutationResponse {
  success: true;
  message: string;
  appointment: Appointment;
}

export interface AppointmentDashboardResponse {
  success: true;
  dashboard: AppointmentDashboardStats;
}
