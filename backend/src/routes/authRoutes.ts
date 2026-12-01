import { Router } from "express";
import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit";
import {
  forgotPassword,
  getMe,
  login,
  register,
  resetPassword,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

const createAuthRateLimiter = (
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

const registerLimiter = createAuthRateLimiter(
  60 * 60 * 1000, // 1 hour
  10,
  "Too many registration attempts. Please try again later."
);

const loginLimiter = createAuthRateLimiter(
  15 * 60 * 1000, // 15 minutes
  10,
  "Too many login attempts. Please try again later."
);

const forgotPasswordLimiter = createAuthRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5,
  "Too many password reset requests. Please try again later."
);

const resetPasswordLimiter = createAuthRateLimiter(
  15 * 60 * 1000, // 15 minutes
  10,
  "Too many password reset attempts. Please try again later."
);

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post("/reset-password", resetPasswordLimiter, resetPassword);
router.get("/me", authenticate, getMe);

export default router;
