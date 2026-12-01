import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createProperty,
  deleteProperty,
  getMyProperties,
  getMyPropertyById,
  getProperties,
  getPropertyById,
  updateProperty,
} from "../controllers/propertyController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

const propertyWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many property modification requests. Please try again later.",
  },
});

// Static routes must be registered before dynamic /:id routes.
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

export default router;
