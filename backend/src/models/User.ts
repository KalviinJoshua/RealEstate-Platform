import bcrypt from "bcryptjs";
import mongoose, { type HydratedDocument, type Model, Schema } from "mongoose";
import { EMAIL_REGEX, PHONE_REGEX } from "../utils/validators.js";

export const USER_ROLES = ["user", "agent", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const BCRYPT_SALT_ROUNDS = 12;
const BCRYPT_MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_LENGTH = 8;

export interface IUser {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export type UserModel = Model<IUser, {}, IUserMethods>;
export type UserDocument = HydratedDocument<IUser, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [100, "Full name must not exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email must not exceed 254 characters"],
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [
        MIN_PASSWORD_LENGTH,
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      ],
      select: false,
      validate: {
        validator(value: string): boolean {
          return Buffer.byteLength(value, "utf8") <= BCRYPT_MAX_PASSWORD_BYTES;
        },
        message: `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes`,
      },
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator(value: string | undefined): boolean {
          if (value === undefined || value === "") {
            return true;
          }
          return PHONE_REGEX.test(value);
        },
        message: "Please provide a valid phone number",
      },
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: "Role must be one of: user, agent, admin",
      },
      default: "user",
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1 });
userSchema.index({ passwordResetToken: 1 }, { sparse: true });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  // Enforce the 72-byte limit again before hashing in case pre-save runs without validation.
  if (Buffer.byteLength(this.password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES) {
    throw new Error(
      `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes`
    );
  }

  const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (
    typeof candidatePassword !== "string" ||
    candidatePassword.length === 0 ||
    Buffer.byteLength(candidatePassword, "utf8") > BCRYPT_MAX_PASSWORD_BYTES
  ) {
    return false;
  }

  if (!this.password) {
    throw new Error("Password hash is not selected on this user document");
  }

  return bcrypt.compare(candidatePassword, this.password);
};

export const User =
  (mongoose.models.User as UserModel | undefined) ??
  mongoose.model<IUser, UserModel>("User", userSchema);
