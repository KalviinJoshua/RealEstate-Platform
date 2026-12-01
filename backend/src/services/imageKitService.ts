import crypto from "node:crypto";
import ImageKit, {
  ImageKitError,
  NotFoundError,
  toFile,
} from "@imagekit/nodejs";
import { AppError } from "../middleware/errorMiddleware.js";
import type { IPropertyImage } from "../models/Property.js";
import { isValidHttpUrl } from "../utils/validators.js";

const IMAGEKIT_BASE_FOLDER = "/realestate/properties";

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ImageKitConfig {
  publicKey: string;
  privateKey: string;
  urlEndpoint: string;
}

export interface UploadPropertyImageInput {
  buffer: Buffer;
  mimeType: string;
  propertyId: string;
  originalName: string;
}

const getValidatedImageKitConfig = (): ImageKitConfig => {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();

  const missing: string[] = [];
  if (!publicKey) missing.push("IMAGEKIT_PUBLIC_KEY");
  if (!privateKey) missing.push("IMAGEKIT_PRIVATE_KEY");
  if (!urlEndpoint) missing.push("IMAGEKIT_URL_ENDPOINT");

  if (missing.length > 0) {
    throw new AppError(
      `Image storage service is not configured. Missing environment variables: ${missing.join(", ")}`,
      500
    );
  }

  if (!isValidHttpUrl(urlEndpoint!)) {
    throw new AppError(
      "IMAGEKIT_URL_ENDPOINT must be a valid HTTP or HTTPS URL",
      500
    );
  }

  return {
    publicKey: publicKey!,
    privateKey: privateKey!,
    urlEndpoint: urlEndpoint!.replace(/\/+$/, ""),
  };
};

const createImageKitClient = (): ImageKit => {
  const config = getValidatedImageKitConfig();
  return new ImageKit({
    privateKey: config.privateKey,
  });
};

const buildSafeFileName = (originalName: string, mimeType: string): string => {
  const ext = MIME_TO_EXTENSION[mimeType] ?? "bin";
  const rawStem = originalName.replace(/\.[^/.]+$/, "");
  const safeStem =
    rawStem
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "property_image";

  return `${safeStem}-${crypto.randomUUID()}.${ext}`;
};

/**
 * Uploads a single validated property image buffer to ImageKit.
 */
export const uploadPropertyImageToCloud = async ({
  buffer,
  mimeType,
  propertyId,
  originalName,
}: UploadPropertyImageInput): Promise<IPropertyImage> => {
  const client = createImageKitClient();
  const fileName = buildSafeFileName(originalName, mimeType);
  const folder = `${IMAGEKIT_BASE_FOLDER}/${propertyId}`;

  try {
    const uploadable = await toFile(buffer, fileName, { type: mimeType });
    const response = await client.files.upload({
      file: uploadable,
      fileName,
      folder,
      useUniqueFileName: true,
    });

    if (!response.url || !response.fileId) {
      throw new AppError(
        "Image storage provider returned an incomplete upload response",
        502
      );
    }

    return {
      url: response.url,
      fileId: response.fileId,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof ImageKitError) {
      throw new AppError(
        "Failed to upload image to cloud storage provider",
        502
      );
    }

    throw new AppError("Unexpected failure while uploading image", 502);
  }
};

/**
 * Deletes an image from ImageKit using its verified file ID.
 */
export const deletePropertyImageFromCloud = async (
  fileId: string,
  options?: { ignoreNotFound?: boolean }
): Promise<void> => {
  const normalizedFileId = fileId.trim();
  if (!normalizedFileId) {
    throw new AppError("Invalid ImageKit file ID", 400);
  }

  const client = createImageKitClient();

  try {
    await client.files.delete(normalizedFileId);
  } catch (error) {
    if (error instanceof NotFoundError && options?.ignoreNotFound) {
      return;
    }

    if (error instanceof ImageKitError) {
      throw new AppError(
        "Failed to delete image from cloud storage provider",
        502
      );
    }

    throw new AppError("Unexpected failure while deleting image", 502);
  }
};

/**
 * Best-effort cleanup for newly uploaded ImageKit files when a request fails.
 * Never throws so the caller can preserve the primary error response.
 */
export const cleanupUploadedImages = async (
  fileIds: string[]
): Promise<void> => {
  if (fileIds.length === 0) {
    return;
  }

  const results = await Promise.allSettled(
    fileIds.map((fileId) =>
      deletePropertyImageFromCloud(fileId, { ignoreNotFound: true })
    )
  );

  const failedCount = results.filter(
    (result) => result.status === "rejected"
  ).length;

  if (failedCount > 0) {
    console.error(
      `ImageKit cleanup failed for ${failedCount} uploaded file(s)`
    );
  }
};
