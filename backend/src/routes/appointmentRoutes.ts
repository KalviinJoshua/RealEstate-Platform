import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  cancelAppointment,
  createAppointment,
  getAppointmentById,
  getAppointmentDashboard,
  getIncomingAppointments,
  getMyAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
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

const appointmentMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many appointment update requests. Please try again later.",
  },
});

// Static routes must be registered before dynamic /:id routes.
router.get("/my-appointments", authenticate, getMyAppointments);
router.get("/incoming", authenticate, getIncomingAppointments);
router.get("/dashboard", authenticate, getAppointmentDashboard);

router.post(
  "/",
  appointmentBookingLimiter,
  optionalAuthenticate,
  createAppointment
);
router.get("/:id", authenticate, getAppointmentById);
router.patch(
  "/:id/status",
  appointmentMutationLimiter,
  authenticate,
  updateAppointmentStatus
);
router.patch(
  "/:id/cancel",
  appointmentMutationLimiter,
  authenticate,
  cancelAppointment
);
router.patch(
  "/:id/reschedule",
  appointmentMutationLimiter,
  authenticate,
  rescheduleAppointment
);

export default router;
