import type { ApiMessageResponse } from "../types/api.ts";
import type {
  AuthResponse,
  ForgotPasswordPayload,
  LoginPayload,
  MeResponse,
  RegisterPayload,
  ResetPasswordPayload,
} from "../types/auth.ts";
import { api } from "./api.ts";

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/register", payload);
    return response.data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", payload);
    return response.data;
  },

  async getMe(): Promise<MeResponse> {
    const response = await api.get<MeResponse>("/auth/me");
    return response.data;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload
  ): Promise<ApiMessageResponse> {
    const response = await api.post<ApiMessageResponse>(
      "/auth/forgot-password",
      payload
    );
    return response.data;
  },

  async resetPassword(
    payload: ResetPasswordPayload
  ): Promise<ApiMessageResponse> {
    const response = await api.post<ApiMessageResponse>(
      "/auth/reset-password",
      payload
    );
    return response.data;
  },
};
