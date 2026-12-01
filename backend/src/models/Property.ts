import mongoose, {
  type HydratedDocument,
  type Model,
  Schema,
  type Types,
} from "mongoose";
import { isValidHttpUrl } from "../utils/validators.js";

export const PROPERTY_TYPES = [
  "apartment",
  "house",
  "villa",
  "land",
  "commercial",
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const LISTING_TYPES = ["sale", "rent"] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const PROPERTY_STATUSES = [
  "available",
  "sold",
  "rented",
  "inactive",
] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const MAX_PROPERTY_IMAGES = 4;
const POSTAL_CODE_REGEX = /^[A-Za-z0-9\s-]{3,12}$/;

export interface IPropertyLocation {
  address: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface IPropertyImage {
  url: string;
  fileId: string;
}

export interface IProperty {
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: number;
  location: IPropertyLocation;
  area: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities: string[];
  images: IPropertyImage[];
  owner: Types.ObjectId;
  status: PropertyStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type PropertyModel = Model<IProperty>;
export type PropertyDocument = HydratedDocument<IProperty>;

const locationSchema = new Schema<IPropertyLocation>(
  {
    address: {
      type: String,
      required: [true, "Street address is required"],
      trim: true,
      minlength: [3, "Address must be at least 3 characters"],
      maxlength: [200, "Address must not exceed 200 characters"],
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
      minlength: [2, "City must be at least 2 characters"],
      maxlength: [100, "City must not exceed 100 characters"],
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
      minlength: [2, "State must be at least 2 characters"],
      maxlength: [100, "State must not exceed 100 characters"],
    },
    postalCode: {
      type: String,
      required: [true, "Postal code is required"],
      trim: true,
      match: [POSTAL_CODE_REGEX, "Please provide a valid postal code"],
    },
  },
  { _id: false }
);

const propertyImageSchema = new Schema<IPropertyImage>(
  {
    url: {
      type: String,
      required: [true, "Image URL is required"],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: "Image URL must be a valid HTTP or HTTPS URL",
      },
    },
    fileId: {
      type: String,
      required: [true, "ImageKit file ID is required"],
      trim: true,
      minlength: [1, "ImageKit file ID cannot be empty"],
      maxlength: [200, "ImageKit file ID must not exceed 200 characters"],
    },
  },
  { _id: false }
);

const propertySchema = new Schema<IProperty, PropertyModel>(
  {
    title: {
      type: String,
      required: [true, "Property title is required"],
      trim: true,
      minlength: [3, "Property title must be at least 3 characters"],
      maxlength: [150, "Property title must not exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Property description is required"],
      trim: true,
      minlength: [10, "Property description must be at least 10 characters"],
      maxlength: [5000, "Property description must not exceed 5000 characters"],
    },
    propertyType: {
      type: String,
      required: [true, "Property type is required"],
      enum: {
        values: PROPERTY_TYPES,
        message:
          "Property type must be one of: apartment, house, villa, land, commercial",
      },
    },
    listingType: {
      type: String,
      required: [true, "Listing type is required"],
      enum: {
        values: LISTING_TYPES,
        message: "Listing type must be either sale or rent",
      },
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Price must be a finite number",
      },
    },
    location: {
      type: locationSchema,
      required: [true, "Property location is required"],
    },
    area: {
      type: Number,
      required: [true, "Area in square feet is required"],
      min: [1, "Area must be at least 1 square foot"],
      validate: {
        validator: Number.isFinite,
        message: "Area must be a finite number",
      },
    },
    bedrooms: {
      type: Number,
      min: [0, "Bedrooms cannot be negative"],
      max: [100, "Bedrooms must not exceed 100"],
      validate: {
        validator(value: number | undefined): boolean {
          return value === undefined || Number.isInteger(value);
        },
        message: "Bedrooms must be a whole number",
      },
    },
    bathrooms: {
      type: Number,
      min: [0, "Bathrooms cannot be negative"],
      max: [100, "Bathrooms must not exceed 100"],
      validate: {
        validator(value: number | undefined): boolean {
          return value === undefined || Number.isFinite(value);
        },
        message: "Bathrooms must be a finite number",
      },
    },
    amenities: {
      type: [String],
      default: [],
      set: (values: unknown): string[] => {
        if (!Array.isArray(values)) {
          return [];
        }
        return values
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
      },
      validate: {
        validator(amenities: string[]): boolean {
          return (
            amenities.length <= 50 &&
            amenities.every((item) => item.length <= 60)
          );
        },
        message:
          "Amenities can include at most 50 entries, each up to 60 characters",
      },
    },
    images: {
      type: [propertyImageSchema],
      default: [],
      validate: {
        validator(images: IPropertyImage[]): boolean {
          return images.length <= MAX_PROPERTY_IMAGES;
        },
        message: `A property can have at most ${MAX_PROPERTY_IMAGES} images`,
      },
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Property owner is required"],
    },
    status: {
      type: String,
      enum: {
        values: PROPERTY_STATUSES,
        message:
          "Property status must be one of: available, sold, rented, inactive",
      },
      default: "available",
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({ owner: 1, status: 1 });
propertySchema.index({ propertyType: 1, listingType: 1, status: 1 });
propertySchema.index({ listingType: 1, status: 1, price: 1 });
propertySchema.index({
  "location.city": 1,
  "location.state": 1,
  "location.postalCode": 1,
});
propertySchema.index({ "location.postalCode": 1 });
propertySchema.index({ price: 1 });
propertySchema.index({ area: 1 });
propertySchema.index({ status: 1, createdAt: -1 });
// Compound indexes supporting public available-property range filters, sorting, and /filters metadata aggregation.
propertySchema.index({ status: 1, price: 1 });
propertySchema.index({ status: 1, area: 1 });
propertySchema.index({ status: 1, "location.city": 1 });
propertySchema.index({ status: 1, "location.state": 1 });

// Note: Case-insensitive (`i`) and unanchored `$regex` filters (keyword search, location search,
// and case-insensitive city/state/postalCode/amenities matching) cannot perform fast B-tree prefix
// lookups without a case-insensitive collation or dedicated search index; selective leading predicates
// such as `status`, `listingType`, `propertyType`, `price`, and `area` narrow candidate scans first.

export const Property =
  (mongoose.models.Property as PropertyModel | undefined) ??
  mongoose.model<IProperty, PropertyModel>("Property", propertySchema);
