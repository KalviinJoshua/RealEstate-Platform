import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Save, X } from "lucide-react";
import {
  LISTING_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type ListingType,
  type PropertyStatus,
  type PropertyType,
} from "../../types/property.ts";
import {
  formatListingTypeLabel,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
} from "../../utils/propertyFormat.ts";
import {
  MAX_ADDRESS_LENGTH,
  MAX_AMENITY_ITEM_LENGTH,
  MAX_CITY_LENGTH,
  MAX_POSTAL_CODE_LENGTH,
  MAX_PROPERTY_AMENITIES,
  MAX_PROPERTY_DESCRIPTION_LENGTH,
  MAX_PROPERTY_TITLE_LENGTH,
  MAX_ROOMS,
  MAX_STATE_LENGTH,
  MIN_PROPERTY_AREA,
  MIN_PROPERTY_PRICE,
  MIN_ROOMS,
  validateAmenityEntry,
  validatePropertyFormValues,
  type PropertyFormErrors,
  type PropertyFormValues,
} from "../../utils/propertyValidation.ts";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from "../common/index.ts";

export interface PropertyFormProps {
  mode: "create" | "edit";
  values: PropertyFormValues;
  onChange: (nextValues: PropertyFormValues) => void;
  onSubmit: (values: PropertyFormValues) => Promise<void> | void;
  isSubmitting: boolean;
  isDirty?: boolean;
  hadInitialBedrooms?: boolean;
  hadInitialBathrooms?: boolean;
  submitLabel?: string;
  extraSections?: ReactNode;
  secondaryAction?: ReactNode;
}

export const PropertyForm = ({
  mode,
  values,
  onChange,
  onSubmit,
  isSubmitting,
  isDirty = false,
  hadInitialBedrooms = false,
  hadInitialBathrooms = false,
  submitLabel,
  extraSections,
  secondaryAction,
}: PropertyFormProps) => {
  const [errors, setErrors] = useState<PropertyFormErrors>({});
  const [amenityInput, setAmenityInput] = useState("");
  const [amenityError, setAmenityError] = useState<string | undefined>();

  const amenityInputId = useId();

  useEffect(() => {
    if (!isDirty || isSubmitting) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty, isSubmitting]);

  const updateField = <K extends keyof PropertyFormValues>(
    field: K,
    value: PropertyFormValues[K]
  ) => {
    onChange({ ...values, [field]: value });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleAddAmenity = () => {
    const result = validateAmenityEntry(amenityInput, values.amenities);
    if (result.error || !result.normalized) {
      setAmenityError(result.error);
      return;
    }

    updateField("amenities", [...values.amenities, result.normalized]);
    setAmenityInput("");
    setAmenityError(undefined);
  };

  const handleRemoveAmenity = (indexToRemove: number) => {
    updateField(
      "amenities",
      values.amenities.filter((_, index) => index !== indexToRemove)
    );
    setAmenityError(undefined);
  };

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validatePropertyFormValues(values, {
      mode,
      hadBedrooms: hadInitialBedrooms,
      hadBathrooms: hadInitialBathrooms,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    await onSubmit(values);
  };

  const propertyTypeOptions = PROPERTY_TYPES.map((type) => ({
    value: type,
    label: formatPropertyTypeLabel(type),
  }));

  const listingTypeOptions = LISTING_TYPES.map((type) => ({
    value: type,
    label: formatListingTypeLabel(type),
  }));

  const statusOptions = PROPERTY_STATUSES.map((status) => ({
    value: status,
    label: formatPropertyStatusLabel(status),
  }));

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
      {/* A. Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Provide a clear title, description, and category for your listing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            name="title"
            label="Property Title"
            placeholder="e.g. Spacious 3 BHK Apartment in Adyar"
            maxLength={MAX_PROPERTY_TITLE_LENGTH}
            value={values.title}
            onChange={(event) => updateField("title", event.target.value)}
            error={errors.title}
            helperText="3 to 150 characters"
            disabled={isSubmitting}
            required
          />

          <div className="space-y-1">
            <Textarea
              name="description"
              label="Description"
              rows={5}
              maxLength={MAX_PROPERTY_DESCRIPTION_LENGTH}
              placeholder="Describe the property layout, surroundings, condition, and key highlights..."
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              error={errors.description}
              disabled={isSubmitting}
              required
            />
            <div className="flex justify-between text-xs text-secondary">
              <span>10 to 5,000 characters</span>
              <span className="tabular-nums">
                {values.description.length} / {MAX_PROPERTY_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              name="propertyType"
              label="Property Type"
              value={values.propertyType}
              onChange={(event) =>
                updateField("propertyType", event.target.value as PropertyType)
              }
              options={propertyTypeOptions}
              error={errors.propertyType}
              disabled={isSubmitting}
              required
            />

            <Select
              name="listingType"
              label="Listing Type"
              value={values.listingType}
              onChange={(event) =>
                updateField("listingType", event.target.value as ListingType)
              }
              options={listingTypeOptions}
              error={errors.listingType}
              disabled={isSubmitting}
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* B. Pricing and Specifications */}
      <Card>
        <CardHeader>
          <CardTitle>Pricing and Specifications</CardTitle>
          <CardDescription>
            All prices are stored in Indian Rupees (INR) and areas in square
            feet (sq ft).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            name="price"
            type="number"
            inputMode="decimal"
            min={MIN_PROPERTY_PRICE}
            step="any"
            label="Price (INR)"
            placeholder="e.g. 4500000"
            value={values.price}
            onChange={(event) => updateField("price", event.target.value)}
            error={errors.price}
            helperText="Enter full amount in INR (0 or greater)"
            disabled={isSubmitting}
            required
          />

          <Input
            name="area"
            type="number"
            inputMode="decimal"
            min={MIN_PROPERTY_AREA}
            step="any"
            label="Area (sq ft)"
            placeholder="e.g. 1650"
            value={values.area}
            onChange={(event) => updateField("area", event.target.value)}
            error={errors.area}
            helperText="Minimum 1 sq ft"
            disabled={isSubmitting}
            required
          />

          <Input
            name="bedrooms"
            type="number"
            inputMode="numeric"
            min={MIN_ROOMS}
            max={MAX_ROOMS}
            step={1}
            label="Bedrooms (optional)"
            placeholder="e.g. 3"
            value={values.bedrooms}
            onChange={(event) => updateField("bedrooms", event.target.value)}
            error={errors.bedrooms}
            helperText="Whole number (0–100); leave blank if not applicable"
            disabled={isSubmitting}
          />

          <Input
            name="bathrooms"
            type="number"
            inputMode="decimal"
            min={MIN_ROOMS}
            max={MAX_ROOMS}
            step="0.5"
            label="Bathrooms (optional)"
            placeholder="e.g. 2"
            value={values.bathrooms}
            onChange={(event) => updateField("bathrooms", event.target.value)}
            error={errors.bathrooms}
            helperText="0–100; leave blank if not applicable"
            disabled={isSubmitting}
          />
        </CardContent>
      </Card>

      {/* C. Location */}
      <Card>
        <CardHeader>
          <CardTitle>Location</CardTitle>
          <CardDescription>
            Enter the property address details shown to prospective buyers or
            tenants.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            name="address"
            label="Street Address"
            placeholder="e.g. 42 Gandhi Nagar Main Road"
            maxLength={MAX_ADDRESS_LENGTH}
            value={values.address}
            onChange={(event) => updateField("address", event.target.value)}
            error={errors.address}
            disabled={isSubmitting}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              name="city"
              label="City"
              placeholder="e.g. Chennai"
              maxLength={MAX_CITY_LENGTH}
              value={values.city}
              onChange={(event) => updateField("city", event.target.value)}
              error={errors.city}
              disabled={isSubmitting}
              required
            />

            <Input
              name="state"
              label="State"
              placeholder="e.g. Tamil Nadu"
              maxLength={MAX_STATE_LENGTH}
              value={values.state}
              onChange={(event) => updateField("state", event.target.value)}
              error={errors.state}
              disabled={isSubmitting}
              required
            />

            <Input
              name="postalCode"
              label="Postal Code"
              placeholder="e.g. 600020"
              maxLength={MAX_POSTAL_CODE_LENGTH}
              value={values.postalCode}
              onChange={(event) => updateField("postalCode", event.target.value)}
              error={errors.postalCode}
              disabled={isSubmitting}
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* D. Amenities */}
      <Card>
        <CardHeader>
          <CardTitle>Amenities</CardTitle>
          <CardDescription>
            Add up to {MAX_PROPERTY_AMENITIES} property amenities (each up to{" "}
            {MAX_AMENITY_ITEM_LENGTH} characters).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="flex-1">
              <label htmlFor={amenityInputId} className="sr-only">
                Amenity name
              </label>
              <Input
                id={amenityInputId}
                type="text"
                maxLength={MAX_AMENITY_ITEM_LENGTH}
                placeholder="e.g. Covered Parking, Elevator, 24/7 Security"
                value={amenityInput}
                onChange={(event) => {
                  setAmenityInput(event.target.value);
                  if (amenityError) setAmenityError(undefined);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddAmenity();
                  }
                }}
                error={amenityError ?? errors.amenities}
                disabled={
                  isSubmitting ||
                  values.amenities.length >= MAX_PROPERTY_AMENITIES
                }
              />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleAddAmenity}
              disabled={
                isSubmitting ||
                values.amenities.length >= MAX_PROPERTY_AMENITIES
              }
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              className="h-10 shrink-0"
            >
              Add Amenity
            </Button>
          </div>

          {values.amenities.length > 0 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {values.amenities.map((amenity, index) => (
                  <span
                    key={`${amenity}-${index}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-primary"
                  >
                    <span>{amenity}</span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleRemoveAmenity(index)}
                      aria-label={`Remove amenity ${amenity}`}
                      className="rounded-full p-0.5 text-secondary transition-colors hover:bg-blue-100 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <p className="text-xs text-secondary tabular-nums">
                {values.amenities.length} / {MAX_PROPERTY_AMENITIES} amenities
              </p>
            </div>
          ) : (
            <p className="text-xs text-secondary">
              No amenities added yet. Optional.
            </p>
          )}
        </CardContent>
      </Card>

      {/* E. Property Status (Edit mode only) */}
      {mode === "edit" && (
        <Card>
          <CardHeader>
            <CardTitle>Listing Status</CardTitle>
            <CardDescription>
              Only properties marked Available appear in public marketplace
              search results.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-w-sm">
            <Select
              name="status"
              label="Property Status"
              value={values.status}
              onChange={(event) =>
                updateField("status", event.target.value as PropertyStatus)
              }
              options={statusOptions}
              error={errors.status}
              disabled={isSubmitting}
              required
            />
          </CardContent>
        </Card>
      )}

      {extraSections}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {secondaryAction}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {submitLabel ??
            (mode === "create"
              ? isSubmitting
                ? "Creating property..."
                : "Create Property"
              : isSubmitting
                ? "Saving changes..."
                : "Save Changes")}
        </Button>
      </div>
    </form>
  );
};
