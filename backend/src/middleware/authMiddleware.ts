import type { Request, RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";
import { User, type UserRole } from "../models/User.js";
import { getJwtSecret, JWT_ALGORITHM } from "../utils/generateToken.js";
import { AppError } from "./errorMiddleware.js";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const extractBearerToken = (authHeader: string | undefined): string | null => {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return null;
  }

  return parts[1];
};

const verifyAccessToken = (token: string, secret: string): JwtPayload => {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: [JWT_ALGORITHM],
    });

    if (typeof decoded !== "object" || decoded === null) {
      throw new AppError("Invalid authentication token", 401);
    }

    return decoded;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError("Authentication token has expired", 401);
    }

    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      throw new AppError("Invalid authentication token", 401);
    }

    throw error;
  }
};

const authenticateFromHeader = async (req: Request): Promise<void> => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw new AppError("Authentication token is missing or malformed", 401);
  }

  const secret = getJwtSecret();
  const payload = verifyAccessToken(token, secret);

  if (
    typeof payload.sub !== "string" ||
    !mongoose.Types.ObjectId.isValid(payload.sub)
  ) {
    throw new AppError("Invalid authentication token payload", 401);
  }

  if (
    typeof payload.tokenVersion !== "number" ||
    !Number.isInteger(payload.tokenVersion) ||
    payload.tokenVersion < 0
  ) {
    throw new AppError("Invalid authentication token version", 401);
  }

  const user = await User.findById(payload.sub)
    .select("_id role tokenVersion")
    .lean();
  if (!user) {
    throw new AppError("Authenticated user no longer exists", 401);
  }

  // Existing users created prior to tokenVersion default to version 0.
  const currentTokenVersion = user.tokenVersion ?? 0;
  if (payload.tokenVersion !== currentTokenVersion) {
    throw new AppError(
      "Authentication token has been invalidated. Please log in again",
      401
    );
  }

  req.user = {
    id: user._id.toString(),
    role: user.role,
  };
};

/**
 * Verifies the Bearer JWT, loads the user from MongoDB, and attaches id and role to req.user.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    await authenticateFromHeader(req);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Allows requests without an Authorization header to proceed as guests,
 * while strictly validating any supplied Authorization header.
 */
export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  try {
    if (req.headers.authorization === undefined) {
      next();
      return;
    }

    await authenticateFromHeader(req);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restricts route access to users whose current database role is in allowedRoles.
 */
export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError("Authentication required", 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError("You do not have permission to perform this action", 403)
      );
      return;
    }

    next();
  };
};
