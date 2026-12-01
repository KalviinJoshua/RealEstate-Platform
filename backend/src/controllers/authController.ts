import type { RequestHandler } from "express";
import { AppError } from "../middleware/errorMiddleware.js";
import { User, type UserDocument, type UserRole } from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";
import { EMAIL_REGEX, PHONE_REGEX } from "../utils/validators.js";

const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_MAX_PASSWORD_BYTES = 72;

interface SafeUserResponse {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const formatSafeUser = (user: UserDocument): SafeUserResponse => {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    ...(user.phone ? { phone: user.phone } : {}),
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  );
};

/**
 * POST /api/auth/register
 * Registers a standard user account and returns a signed JWT.
 */
export const register: RequestHandler = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    const { fullName, email, password, phone, role } = req.body;

    if (role !== undefined && role !== "user") {
      throw new AppError(
        "Unauthorized role assignment. Public registration creates user accounts only",
        403
      );
    }

    if (typeof fullName !== "string" || fullName.trim().length < 2) {
      throw new AppError(
        "Full name is required and must be at least 2 characters",
        400
      );
    }

    const normalizedFullName = fullName.trim();
    if (normalizedFullName.length > 100) {
      throw new AppError("Full name must not exceed 100 characters", 400);
    }

    if (typeof email !== "string") {
      throw new AppError("A valid email address is required", 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      throw new AppError("Please provide a valid email address", 400);
    }

    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      throw new AppError(
        `Password is required and must be at least ${MIN_PASSWORD_LENGTH} characters`,
        400
      );
    }

    if (Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES) {
      throw new AppError(
        `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes`,
        400
      );
    }

    let normalizedPhone: string | undefined;
    if (phone !== undefined) {
      if (typeof phone !== "string") {
        throw new AppError("Phone number must be a string", 400);
      }

      const trimmedPhone = phone.trim();
      if (trimmedPhone.length > 0) {
        if (!PHONE_REGEX.test(trimmedPhone)) {
          throw new AppError("Please provide a valid phone number", 400);
        }
        normalizedPhone = trimmedPhone;
      }
    }

    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError("An account with this email already exists", 409);
    }

    let createdUser: UserDocument;
    try {
      createdUser = await User.create({
        fullName: normalizedFullName,
        email: normalizedEmail,
        password,
        ...(normalizedPhone ? { phone: normalizedPhone } : {}),
        role: "user",
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError("An account with this email already exists", 409);
      }
      throw error;
    }

    const token = generateToken(createdUser._id.toString());

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: formatSafeUser(createdUser),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates a user by email and password and returns a signed JWT.
 */
export const login: RequestHandler = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      throw new AppError("Email and password are required", 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError("Please provide a valid email address", 400);
    }

    if (password.length === 0) {
      throw new AppError("Password is required", 400);
    }

    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile without sensitive credentials.
 */
export const getMe: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const user = await User.findById(req.user.id).select(
      "-password -passwordResetToken -passwordResetExpires"
    );

    if (!user) {
      throw new AppError("Authenticated user no longer exists", 401);
    }

    res.status(200).json({
      success: true,
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};
