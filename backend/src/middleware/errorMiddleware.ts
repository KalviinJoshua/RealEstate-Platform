import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";

export interface ErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: ErrorDetail[];

  constructor(
    message: string,
    statusCode = 500,
    errors?: ErrorDetail[]
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isOperational = true;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

interface MongoDuplicateKeyError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  body?: unknown;
}

const isProduction = (): boolean => process.env.NODE_ENV === "production";

const isJsonSyntaxError = (err: unknown): err is JsonSyntaxError => {
  return (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as JsonSyntaxError).status === 400 &&
    "body" in err
  );
};

const isDuplicateKeyError = (err: unknown): err is MongoDuplicateKeyError => {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as MongoDuplicateKeyError).code === 11000
  );
};

const isJwtError = (err: unknown): err is Error => {
  return (
    err instanceof Error &&
    (err.name === "JsonWebTokenError" ||
      err.name === "TokenExpiredError" ||
      err.name === "NotBeforeError")
  );
};

/**
 * Handles unknown API routes with a 404 operational error.
 */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Centralized Express error-handling middleware.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    message = "Invalid JSON request body";
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((fieldError) => ({
      field: fieldError.path,
      message: fieldError.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message =
      err.kind === "ObjectId"
        ? `Invalid identifier for ${err.path}`
        : `Invalid value for ${err.path}`;
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue) : [];
    message =
      duplicateFields.length > 0
        ? `Duplicate value for ${duplicateFields.join(", ")}`
        : "Duplicate resource value";
  } else if (isJwtError(err)) {
    statusCode = 401;
    message =
      err.name === "TokenExpiredError"
        ? "Authentication token has expired"
        : "Invalid authentication token";
  }

  if (statusCode >= 500) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error(`[Error ${statusCode}]: ${errorMessage}`);
    if (isProduction()) {
      message = "Internal server error";
      errors = undefined;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
    ...(!isProduction() && statusCode >= 500 && err instanceof Error
      ? { stack: err.stack }
      : {}),
  });
};
