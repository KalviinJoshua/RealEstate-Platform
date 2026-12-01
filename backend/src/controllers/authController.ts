import crypto from "node:crypto";
import type { RequestHandler } from "express";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  hashPassword,
  MIN_PASSWORD_LENGTH,
  User,
  type UserDocument,
  type UserRole,
} from "../models/User.js";
import {
  getFrontendUrl,
  sendPasswordResetEmail,
} from "../services/emailService.js";
import { generateToken } from "../utils/generateToken.js";
import { EMAIL_REGEX, PHONE_REGEX } from "../utils/validators.js";

const RESET_TOKEN_BYTES = 32;
const RESET_TOKEN_HEX_REGEX = /^[a-f0-9]{64}$/i;
const RESET_TOKEN_EXPIRY_MINUTES = 15;
const RESET_TOKEN_EXPIRY_MS = RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000;
const GENERIC_FORGOT_PASSWORD_MESSAGE =
  "If an account with that email exists, a password reset link has been sent.";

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

const validateAndNormalizeEmail = (email: unknown): string => {
  if (typeof email !== "string") {
    throw new AppError("Please provide a valid email address", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !EMAIL_REGEX.test(normalizedEmail)
  ) {
    throw new AppError("Please provide a valid email address", 400);
  }

  return normalizedEmail;
};

const validateNewPassword = (password: unknown): string => {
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

  return password;
};

const hashResetToken = (rawToken: string): string => {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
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

    const normalizedEmail = validateAndNormalizeEmail(email);
    const validPassword = validateNewPassword(password);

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
        password: validPassword,
        ...(normalizedPhone ? { phone: normalizedPhone } : {}),
        role: "user",
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError("An account with this email already exists", 409);
      }
      throw error;
    }

    const token = generateToken(
      createdUser._id.toString(),
      createdUser.tokenVersion ?? 0
    );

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

    const normalizedEmail = validateAndNormalizeEmail(email);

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

    const token = generateToken(user._id.toString(), user.tokenVersion ?? 0);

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

/**
 * POST /api/auth/forgot-password
 * Generates a short-lived password reset token and emails the reset link without leaking account existence.
 */
export const forgotPassword: RequestHandler = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    const normalizedEmail = validateAndNormalizeEmail(req.body.email);

    const user = await User.findOne({ email: normalizedEmail })
      .select("_id fullName email")
      .lean();

    if (!user) {
      res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_PASSWORD_MESSAGE,
      });
      return;
    }

    const rawToken = crypto.randomBytes(RESET_TOKEN_BYTES).toString("hex");
    const hashedToken = hashResetToken(rawToken);
    const resetExpires = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordResetToken: hashedToken,
          passwordResetExpires: resetExpires,
        },
      }
    );

    try {
      const frontendUrl = getFrontendUrl();
      const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
        expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
      });
    } catch {
      // Only clear this exact token so a concurrent newer reset request is not wiped out.
      await User.updateOne(
        {
          _id: user._id,
          passwordResetToken: hashedToken,
        },
        {
          $unset: {
            passwordResetToken: 1,
            passwordResetExpires: 1,
          },
        }
      );
      console.error("Password reset email delivery failed");
    }

    res.status(200).json({
      success: true,
      message: GENERIC_FORGOT_PASSWORD_MESSAGE,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password
 * Atomically verifies and consumes a password reset token, updates the password hash, and invalidates existing JWTs.
 */
export const resetPassword: RequestHandler = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Request body must be a JSON object", 400);
    }

    const { token, password } = req.body;

    if (typeof token !== "string") {
      throw new AppError("A valid password reset token is required", 400);
    }

    const normalizedToken = token.trim();
    if (!RESET_TOKEN_HEX_REGEX.test(normalizedToken)) {
      throw new AppError("Invalid password reset token format", 400);
    }

    const validPassword = validateNewPassword(password);
    const hashedToken = hashResetToken(normalizedToken);
    const hashedPassword = await hashPassword(validPassword);

    // Atomically claim the token, set the bcrypt hash, clear reset fields, and increment tokenVersion.
    const updatedUser = await User.findOneAndUpdate(
      {
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
      },
      {
        $set: {
          password: hashedPassword,
        },
        $unset: {
          passwordResetToken: 1,
          passwordResetExpires: 1,
        },
        $inc: {
          tokenVersion: 1,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedUser) {
      throw new AppError("Password reset token is invalid or has expired", 400);
    }

    res.status(200).json({
      success: true,
      message:
        "Password has been reset successfully. Please log in with your new password.",
    });
  } catch (error) {
    next(error);
  }
};
