import axios, { type AxiosRequestConfig } from "axios";
import type { ApiError, ApiErrorDetail } from "../types/api.ts";

const DEFAULT_API_BASE_URL = "http://localhost:5000/api";
const DEFAULT_TIMEOUT_MS = 15_000;

const PUBLIC_AUTH_NO_LOGOUT_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
];

const resolveApiBaseUrl = (): string => {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === "string" && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE_URL;
};

export class ApiRequestError extends Error implements ApiError {
  readonly status: number;
  readonly errors?: ApiErrorDetail[];
  readonly isNetworkError?: boolean;
  readonly isTimeout?: boolean;
  readonly isCanceled?: boolean;

  constructor(payload: ApiError) {
    super(payload.message);
    this.name = "ApiRequestError";
    this.status = payload.status;
    this.errors = payload.errors;
    this.isNetworkError = payload.isNetworkError;
    this.isTimeout = payload.isTimeout;
    this.isCanceled = payload.isCanceled;
  }
}

export const isApiRequestError = (
  error: unknown
): error is ApiRequestError => {
  return error instanceof ApiRequestError;
};

export const isRequestCanceled = (error: unknown): boolean => {
  if (error instanceof ApiRequestError) {
    return Boolean(error.isCanceled);
  }
  if (axios.isCancel(error)) {
    return true;
  }
  return error instanceof DOMException && error.name === "AbortError";
};

interface BackendErrorBody {
  message?: unknown;
  errors?: unknown;
}

const parseBackendErrors = (rawErrors: unknown): ApiErrorDetail[] | undefined => {
  if (!Array.isArray(rawErrors)) {
    return undefined;
  }

  const parsed: ApiErrorDetail[] = [];
  for (const item of rawErrors) {
    if (
      typeof item === "object" &&
      item !== null &&
      "message" in item &&
      typeof (item as { message: unknown }).message === "string"
    ) {
      const field =
        "field" in item && typeof (item as { field: unknown }).field === "string"
          ? (item as { field: string }).field
          : undefined;
      parsed.push({
        ...(field ? { field } : {}),
        message: (item as { message: string }).message,
      });
    }
  }

  return parsed.length > 0 ? parsed : undefined;
};

export const normalizeApiError = (error: unknown): ApiRequestError => {
  if (error instanceof ApiRequestError) {
    return error;
  }

  if (axios.isCancel(error)) {
    return new ApiRequestError({
      status: 0,
      message: "Request was cancelled.",
      isCanceled: true,
    });
  }

  if (axios.isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") {
      return new ApiRequestError({
        status: 0,
        message: "Request was cancelled.",
        isCanceled: true,
      });
    }

    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new ApiRequestError({
        status: 408,
        message: "The request timed out. Please try again.",
        isTimeout: true,
      });
    }

    if (!error.response) {
      return new ApiRequestError({
        status: 0,
        message: "Unable to reach the server. Please check your connection.",
        isNetworkError: true,
      });
    }

    const { status, data } = error.response;
    const body =
      typeof data === "object" && data !== null
        ? (data as BackendErrorBody)
        : undefined;

    const message =
      typeof body?.message === "string" && body.message.trim().length > 0
        ? body.message
        : `Request failed with status ${status}`;

    return new ApiRequestError({
      status,
      message,
      errors: parseBackendErrors(body?.errors),
    });
  }

  if (error instanceof Error) {
    return new ApiRequestError({
      status: 0,
      message: error.message || "An unexpected error occurred.",
    });
  }

  return new ApiRequestError({
    status: 0,
    message: "An unexpected error occurred.",
  });
};

type TokenGetter = () => string | null;
type UnauthorizedHandler = () => void;

let tokenGetter: TokenGetter = () => null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers token retrieval and 401 unauthorized callbacks without introducing
 * a circular dependency between the Axios instance and AuthContext.
 */
export const registerApiAuthHandlers = (handlers: {
  getToken: TokenGetter;
  onUnauthorized: UnauthorizedHandler;
}): void => {
  tokenGetter = handlers.getToken;
  unauthorizedHandler = handlers.onUnauthorized;
};

interface RequestConfigWithAuthFlag extends AxiosRequestConfig {
  _hadAuthToken?: boolean;
}

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = tokenGetter();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    (config as RequestConfigWithAuthFlag)._hadAuthToken = true;
  }

  // Let the browser set multipart/form-data boundaries automatically for FormData payloads.
  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestConfig = error.config as RequestConfigWithAuthFlag | undefined;
      const requestUrl = requestConfig?.url ?? "";
      const isAuthCredentialEndpoint = PUBLIC_AUTH_NO_LOGOUT_PATHS.some((path) =>
        requestUrl.includes(path)
      );

      if (
        requestConfig?._hadAuthToken &&
        !isAuthCredentialEndpoint &&
        unauthorizedHandler
      ) {
        unauthorizedHandler();
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
