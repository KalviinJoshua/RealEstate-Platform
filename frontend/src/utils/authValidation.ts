import { normalizeApiError } from "../services/api.ts";

export const MIN_FULL_NAME_LENGTH = 2;
export const MAX_FULL_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 8;
export const BCRYPT_MAX_PASSWORD_BYTES = 72;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;
export const RESET_TOKEN_HEX_REGEX = /^[a-f0-9]{64}$/i;

const utf8Encoder = new TextEncoder();

export const getUtf8ByteLength = (value: string): number => {
  return utf8Encoder.encode(value).length;
};

export const normalizeEmail = (email: string): string => {
  return email.trim().toLowerCase();
};

export const validateFullName = (fullName: string): string | undefined => {
  const trimmed = fullName.trim();
  if (trimmed.length < MIN_FULL_NAME_LENGTH) {
    return `Full name is required and must be at least ${MIN_FULL_NAME_LENGTH} characters.`;
  }
  if (trimmed.length > MAX_FULL_NAME_LENGTH) {
    return `Full name must not exceed ${MAX_FULL_NAME_LENGTH} characters.`;
  }
  return undefined;
};

export const validateEmail = (email: string): string | undefined => {
  const normalized = normalizeEmail(email);
  if (
    !normalized ||
    normalized.length > MAX_EMAIL_LENGTH ||
    !EMAIL_REGEX.test(normalized)
  ) {
    return "Please enter a valid email address.";
  }
  return undefined;
};

export const validatePhone = (phone: string): string | undefined => {
  const trimmed = phone.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return "Please enter a valid phone number (7 to 20 characters).";
  }
  return undefined;
};

export const validateLoginPassword = (password: string): string | undefined => {
  if (password.length === 0) {
    return "Password is required.";
  }
  return undefined;
};

export const validateNewPassword = (password: string): string | undefined => {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (getUtf8ByteLength(password) > BCRYPT_MAX_PASSWORD_BYTES) {
    return `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} UTF-8 bytes.`;
  }
  return undefined;
};

export const validateConfirmPassword = (
  password: string,
  confirmPassword: string
): string | undefined => {
  if (confirmPassword.length === 0) {
    return "Please confirm your password.";
  }
  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }
  return undefined;
};

export const isValidResetToken = (token: string | null): token is string => {
  if (typeof token !== "string") {
    return false;
  }
  return RESET_TOKEN_HEX_REGEX.test(token.trim());
};

export interface PasswordRequirementsStatus {
  hasValue: boolean;
  minLengthMet: boolean;
  maxBytesMet: boolean;
  utf8Bytes: number;
}

export const getPasswordRequirementsStatus = (
  password: string
): PasswordRequirementsStatus => {
  const utf8Bytes = getUtf8ByteLength(password);
  return {
    hasValue: password.length > 0,
    minLengthMet: password.length >= MIN_PASSWORD_LENGTH,
    maxBytesMet: utf8Bytes <= BCRYPT_MAX_PASSWORD_BYTES,
    utf8Bytes,
  };
};

export type PasswordStrengthLevel = "empty" | "weak" | "fair" | "good" | "strong";

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: string;
  score: number;
}

export const getPasswordStrength = (
  password: string
): PasswordStrengthResult => {
  if (password.length === 0) {
    return { level: "empty", label: "", score: 0 };
  }

  const bytes = getUtf8ByteLength(password);
  if (password.length < MIN_PASSWORD_LENGTH || bytes > BCRYPT_MAX_PASSWORD_BYTES) {
    return { level: "weak", label: "Weak", score: 1 };
  }

  let variety = 0;
  if (/[a-z]/.test(password)) variety += 1;
  if (/[A-Z]/.test(password)) variety += 1;
  if (/[0-9]/.test(password)) variety += 1;
  if (/[^a-zA-Z0-9]/.test(password)) variety += 1;

  if (password.length >= 12 && variety >= 3) {
    return { level: "strong", label: "Strong", score: 4 };
  }
  if (password.length >= 10 && variety >= 2) {
    return { level: "good", label: "Good", score: 3 };
  }
  if (variety >= 2) {
    return { level: "fair", label: "Fair", score: 2 };
  }
  return { level: "weak", label: "Weak", score: 1 };
};

export interface ParsedAuthApiError {
  formError: string;
  fieldErrors: Record<string, string>;
}

const getSafeErrorMessage = (status: number, message: string): string => {
  if (status >= 500) {
    return "Our servers are temporarily unavailable. Please try again in a moment.";
  }
  if (status === 429) {
    return message || "Too many requests. Please wait a few minutes and try again.";
  }
  if (status === 401) {
    return "Invalid email or password.";
  }
  return message;
};

export const parseAuthApiError = (
  error: unknown,
  fallbackMessage: string
): ParsedAuthApiError => {
  const normalized = normalizeApiError(error);
  const fieldErrors: Record<string, string> = {};

  if (normalized.errors && normalized.status < 500) {
    for (const detail of normalized.errors) {
      if (detail.field && detail.message && !fieldErrors[detail.field]) {
        fieldErrors[detail.field] = detail.message;
      }
    }
  }

  if (normalized.isTimeout) {
    return {
      formError: "The request timed out. Please check your connection and try again.",
      fieldErrors,
    };
  }

  if (normalized.isNetworkError) {
    return {
      formError: "Unable to reach the server. Please check your internet connection.",
      fieldErrors,
    };
  }

  if (normalized.status === 409) {
    const message =
      normalized.message || "An account with this email already exists.";
    fieldErrors.email = message;
    return {
      formError: "",
      fieldErrors,
    };
  }

  const safeMessage = getSafeErrorMessage(
    normalized.status,
    normalized.message || fallbackMessage
  );

  return {
    formError: safeMessage,
    fieldErrors,
  };
};
