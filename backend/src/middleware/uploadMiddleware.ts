import type { RequestHandler } from "express";
import multer from "multer";
import { MAX_PROPERTY_IMAGES } from "../models/Property.js";
import { AppError } from "./errorMiddleware.js";

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type SupportedImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface ValidatedUploadedImage {
  buffer: Buffer;
  mimeType: SupportedImageMimeType;
  originalName: string;
  size: number;
}

/**
 * Inspects file magic bytes to verify actual JPEG, PNG, or WebP signatures.
 */
export const detectImageSignature = (
  buffer: Buffer
): SupportedImageMimeType | null => {
  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" <4 bytes> "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
};

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE_BYTES,
    files: MAX_PROPERTY_IMAGES,
    fields: 10,
    fieldNameSize: 100,
    fieldSize: 64 * 1024,
    parts: 15,
    headerPairs: 100,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError(
          "Unsupported image type. Only JPEG, PNG, and WebP images are allowed",
          415
        )
      );
      return;
    }

    callback(null, true);
  },
}).array("images", MAX_PROPERTY_IMAGES);

/**
 * Parses multipart/form-data image uploads into memory and maps Multer errors to AppError.
 */
export const uploadPropertyImagesMiddleware: RequestHandler = (
  req,
  res,
  next
) => {
  multerUpload(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      switch (error.code) {
        case "LIMIT_FILE_SIZE":
          next(new AppError("Each image file must not exceed 5 MB", 413));
          return;
        case "LIMIT_FILE_COUNT":
        case "LIMIT_UNEXPECTED_FILE":
          next(
            new AppError(
              `At most ${MAX_PROPERTY_IMAGES} images can be uploaded in the 'images' field`,
              400
            )
          );
          return;
        case "LIMIT_PART_COUNT":
        case "LIMIT_FIELD_COUNT":
        case "LIMIT_FIELD_KEY":
        case "LIMIT_FIELD_VALUE":
          next(new AppError("Multipart request limits exceeded", 400));
          return;
        default:
          next(new AppError("Invalid multipart upload payload", 400));
          return;
      }
    }

    next(error);
  });
};

/**
 * Validates that uploaded files are non-empty and match real JPEG, PNG, or WebP signatures.
 */
export const extractValidatedImages = (
  files: Express.Request["files"]
): ValidatedUploadedImage[] => {
  if (!Array.isArray(files) || files.length === 0) {
    throw new AppError(
      "At least one image file is required in the 'images' field",
      400
    );
  }

  if (files.length > MAX_PROPERTY_IMAGES) {
    throw new AppError(
      `At most ${MAX_PROPERTY_IMAGES} images can be uploaded per request`,
      400
    );
  }

  return files.map((file) => {
    if (!file.buffer || file.size === 0 || file.buffer.length === 0) {
      throw new AppError("Uploaded image file cannot be empty", 400);
    }

    const detectedMime = detectImageSignature(file.buffer);
    if (!detectedMime) {
      throw new AppError(
        "Invalid or unsupported image signature. Only JPEG, PNG, and WebP images are allowed",
        415
      );
    }

    if (detectedMime !== file.mimetype) {
      throw new AppError(
        "Uploaded file content does not match its declared image MIME type",
        415
      );
    }

    return {
      buffer: file.buffer,
      mimeType: detectedMime,
      originalName: file.originalname || "image",
      size: file.size,
    };
  });
};
