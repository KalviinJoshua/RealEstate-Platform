import mongoose from "mongoose";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;

export const POSTAL_CODE_REGEX = /^[A-Za-z0-9\s-]{3,12}$/;

const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;

/**
 * Validates that a string is a well-formed HTTP or HTTPS URL.
 */
export const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * Checks that a value is a non-null plain object (not an array).
 */
export const isPlainObject = (
  value: unknown
): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

/**
 * Validates a strict 24-character hexadecimal MongoDB ObjectId string.
 */
export const isValidObjectId = (value: unknown): value is string => {
  return (
    typeof value === "string" &&
    OBJECT_ID_HEX_REGEX.test(value) &&
    mongoose.Types.ObjectId.isValid(value)
  );
};
