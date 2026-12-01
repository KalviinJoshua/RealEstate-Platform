import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createAppointment,
  getAppointmentById,
  getMyAppointments,
} from "../controllers/appointmentController.js";
import {
  authenticate,
  optionalAuthenticate,
} from "../middleware/authMiddleware.js";

const router = Router();

const appointmentBookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many appointment booking requests. Please try again later.",
  },
});

// Static routes must be registered before dynamic /:id routes.
router.get("/my-appointments", authenticate, getMyAppointments);

router.post(
  "/",
  appointmentBookingLimiter,
  optionalAuthenticate,
  createAppointment
);
router.get("/:id", authenticate, getAppointmentById);

export default router;
