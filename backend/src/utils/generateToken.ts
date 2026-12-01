import jwt, { type Algorithm, type SignOptions } from "jsonwebtoken";

export const JWT_ALGORITHM: Algorithm = "HS256";
const DEFAULT_JWT_EXPIRES_IN = "7d";
const DURATION_REGEX = /^\d+(ms|s|m|h|d|w|y)$/i;

/**
 * Retrieves and validates JWT_SECRET from environment variables.
 * Never falls back to a hardcoded secret.
 */
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error(
      "JWT_SECRET environment variable is required and cannot be empty"
    );
  }

  return secret;
};

/**
 * Resolves JWT_EXPIRES_IN from environment variables with format validation.
 */
export const getJwtExpiresIn = (): NonNullable<SignOptions["expiresIn"]> => {
  const rawExpiresIn = process.env.JWT_EXPIRES_IN?.trim();

  if (!rawExpiresIn) {
    return DEFAULT_JWT_EXPIRES_IN;
  }

  if (/^\d+$/.test(rawExpiresIn)) {
    const seconds = Number(rawExpiresIn);
    if (!Number.isSafeInteger(seconds) || seconds <= 0) {
      throw new Error(
        "JWT_EXPIRES_IN numeric value must be a positive integer"
      );
    }
    return seconds;
  }

  if (!DURATION_REGEX.test(rawExpiresIn)) {
    throw new Error(
      "JWT_EXPIRES_IN must be a positive integer or a valid duration string (e.g., 15m, 1h, 7d)"
    );
  }

  return rawExpiresIn as NonNullable<SignOptions["expiresIn"]>;
};

export interface AccessTokenPayload {
  tokenVersion: number;
}

/**
 * Generates a signed JWT access token with the user ID as the subject and tokenVersion claim.
 */
export const generateToken = (
  userId: string,
  tokenVersion = 0
): string => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("User ID is required to generate an access token");
  }

  if (!Number.isInteger(tokenVersion) || tokenVersion < 0) {
    throw new Error("Token version must be a non-negative integer");
  }

  const secret = getJwtSecret();
  const expiresIn = getJwtExpiresIn();

  const payload: AccessTokenPayload = { tokenVersion };

  return jwt.sign(payload, secret, {
    algorithm: JWT_ALGORITHM,
    expiresIn,
    subject: normalizedUserId,
  });
};
