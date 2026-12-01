import mongoose, {
  type HydratedDocument,
  type Model,
  Schema,
  type Types,
} from "mongoose";
import { EMAIL_REGEX, PHONE_REGEX } from "../utils/validators.js";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface IAppointment {
  property: Types.ObjectId;
  user?: Types.ObjectId;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
  appointmentDate: Date;
  message?: string;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type AppointmentModel = Model<IAppointment>;
export type AppointmentDocument = HydratedDocument<IAppointment>;

const appointmentSchema = new Schema<IAppointment, AppointmentModel>(
  {
    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: [true, "Property reference is required"],
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    visitorName: {
      type: String,
      required: [true, "Visitor name is required"],
      trim: true,
      minlength: [2, "Visitor name must be at least 2 characters"],
      maxlength: [100, "Visitor name must not exceed 100 characters"],
    },
    visitorEmail: {
      type: String,
      required: [true, "Visitor email is required"],
      lowercase: true,
      trim: true,
      maxlength: [254, "Visitor email must not exceed 254 characters"],
      match: [EMAIL_REGEX, "Please provide a valid visitor email address"],
    },
    visitorPhone: {
      type: String,
      required: [true, "Visitor phone number is required"],
      trim: true,
      match: [PHONE_REGEX, "Please provide a valid visitor phone number"],
    },
    appointmentDate: {
      type: Date,
      required: [true, "Appointment date and time are required"],
      validate: {
        validator(this: unknown, value: Date): boolean {
          if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
            return false;
          }

          // Enforce future dates when creating or rescheduling, without blocking status updates on past appointments.
          const doc = this as {
            isNew?: boolean;
            isModified?: (path: string) => boolean;
          };
          if (
            typeof doc?.isModified === "function" &&
            (doc.isNew || doc.isModified("appointmentDate"))
          ) {
            return value.getTime() > Date.now();
          }

          return true;
        },
        message: "Appointment date and time must be a valid future date",
      },
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, "Message must not exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message:
          "Status must be one of: pending, confirmed, cancelled, completed",
      },
      default: "pending",
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason must not exceed 500 characters"],
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ property: 1, appointmentDate: 1 });
appointmentSchema.index({ property: 1, status: 1, appointmentDate: 1 });
appointmentSchema.index({ user: 1, appointmentDate: -1 }, { sparse: true });
appointmentSchema.index({ visitorEmail: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
// Prevent duplicate active bookings for the same property, visitor email, and exact UTC timestamp
// without blocking other visitors or re-booking after cancellation/completion.
appointmentSchema.index(
  { property: 1, visitorEmail: 1, appointmentDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "confirmed"] },
    },
  }
);

export const Appointment =
  (mongoose.models.Appointment as AppointmentModel | undefined) ??
  mongoose.model<IAppointment, AppointmentModel>(
    "Appointment",
    appointmentSchema
  );
