import { Router } from "express";
import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit";
import {
  createProperty,
  deleteProperty,
  deletePropertyImageHandler,
  getMyProperties,
  getMyPropertyById,
  getProperties,
  getPropertyById,
  getPropertyFilters,
  reorderPropertyImages,
  updateProperty,
  uploadPropertyImages,
  verifyPropertyImageUploadAccess,
} from "../controllers/propertyController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { uploadPropertyImagesMiddleware } from "../middleware/uploadMiddleware.js";

const router = Router();

const createPropertyRateLimiter = (
  windowMs: number,
  limit: number,
  message: string
): RateLimitRequestHandler => {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  });
};

const propertyWriteLimiter = createPropertyRateLimiter(
  15 * 60 * 1000, // 15 minutes
  30,
  "Too many property modification requests. Please try again later."
);

const imageUploadLimiter = createPropertyRateLimiter(
  15 * 60 * 1000, // 15 minutes
  15,
  "Too many image upload requests. Please try again later."
);

const imageMutationLimiter = createPropertyRateLimiter(
  15 * 60 * 1000, // 15 minutes
  30,
  "Too many image management requests. Please try again later."
);

// Static routes must be registered before dynamic /:id routes.
router.get("/filters", getPropertyFilters);
router.get("/my-properties", authenticate, getMyProperties);
router.get("/my-properties/:id", authenticate, getMyPropertyById);

router.get("/", getProperties);
router.get("/:id", getPropertyById);

router.post(
  "/",
  propertyWriteLimiter,
  authenticate,
  authorize("user", "agent", "admin"),
  createProperty
);
router.patch("/:id", propertyWriteLimiter, authenticate, updateProperty);
router.delete("/:id", propertyWriteLimiter, authenticate, deleteProperty);

// Property image endpoints: enforce rate limit, JWT auth, and ownership before Multer buffers multipart uploads.
router.post(
  "/:id/images",
  imageUploadLimiter,
  authenticate,
  verifyPropertyImageUploadAccess,
  uploadPropertyImagesMiddleware,
  uploadPropertyImages
);
router.patch(
  "/:id/images/reorder",
  imageMutationLimiter,
  authenticate,
  reorderPropertyImages
);
router.delete(
  "/:id/images/:fileId",
  imageMutationLimiter,
  authenticate,
  deletePropertyImageHandler
);

export default router;
