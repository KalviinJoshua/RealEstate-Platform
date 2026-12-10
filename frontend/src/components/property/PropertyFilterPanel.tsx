import { useId, type FormEvent } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  LISTING_TYPES,
  PROPERTY_TYPES,
  type ListingType,
  type PropertyFilterMetadata,
  type PropertyType,
} from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatExactPriceINR,
  formatListingTypeLabel,
  formatPropertyTypeLabel,
} from "../../utils/propertyFormat.ts";
import {
  MAX_LOCATION_FILTER_LENGTH,
  MAX_POSTAL_CODE_LENGTH,
  type PropertyFilterDraft,
  type PropertyFilterErrors,
} from "../../utils/propertyQueryParams.ts";
import { Button, Input, Select } from "../common/index.ts";

export interface PropertyFilterPanelProps {
  draft: PropertyFilterDraft;
  errors: PropertyFilterErrors;
  metadata: PropertyFilterMetadata | null;
  onDraftChange: (patch: Partial<PropertyFilterDraft>) => void;
  onApply: () => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  className?: string;
}

const BEDROOM_OPTIONS = [
  { value: "", label: "Any bedrooms" },
  { value: "1", label: "1+ Bedrooms" },
  { value: "2", label: "2+ Bedrooms" },
  { value: "3", label: "3+ Bedrooms" },
  { value: "4", label: "4+ Bedrooms" },
  { value: "5", label: "5+ Bedrooms" },
] as const;

const BATHROOM_OPTIONS = [
  { value: "", label: "Any bathrooms" },
  { value: "1", label: "1+ Bathrooms" },
  { value: "2", label: "2+ Bathrooms" },
  { value: "3", label: "3+ Bathrooms" },
  { value: "4", label: "4+ Bathrooms" },
] as const;

export const PropertyFilterPanel = ({
  draft,
  errors,
  metadata,
  onDraftChange,
  onApply,
  onReset,
  hasActiveFilters,
  className,
}: PropertyFilterPanelProps) => {
  const citiesListId = useId();
  const statesListId = useId();

  const availablePropertyTypes =
    metadata && metadata.propertyTypes.length > 0
      ? metadata.propertyTypes
      : PROPERTY_TYPES;

  const availableListingTypes =
    metadata && metadata.listingTypes.length > 0
      ? metadata.listingTypes
      : LISTING_TYPES;

  const propertyTypeOptions = [
    { value: "", label: "All property types" },
    ...availablePropertyTypes.map((type) => ({
      value: type,
      label: formatPropertyTypeLabel(type),
    })),
  ];

  const bedroomOptions =
    draft.bedrooms &&
    !BEDROOM_OPTIONS.some((opt) => opt.value === draft.bedrooms)
      ? [
          ...BEDROOM_OPTIONS,
          { value: draft.bedrooms, label: `${draft.bedrooms}+ Bedrooms` },
        ]
      : BEDROOM_OPTIONS;

  const bathroomOptions =
    draft.bathrooms &&
    !BATHROOM_OPTIONS.some((opt) => opt.value === draft.bathrooms)
      ? [
          ...BATHROOM_OPTIONS,
          { value: draft.bathrooms, label: `${draft.bathrooms}+ Bathrooms` },
        ]
      : BATHROOM_OPTIONS;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply();
  };

  const priceHint =
    metadata?.priceRange &&
    metadata.priceRange.min !== null &&
    metadata.priceRange.max !== null
      ? `Available: ${formatExactPriceINR(metadata.priceRange.min)} – ${formatExactPriceINR(metadata.priceRange.max)}`
      : undefined;

  const areaHint =
    metadata?.areaRange &&
    metadata.areaRange.min !== null &&
    metadata.areaRange.max !== null
      ? `Available: ${metadata.areaRange.min.toLocaleString("en-IN")} – ${metadata.areaRange.max.toLocaleString("en-IN")} sq ft`
      : undefined;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn("space-y-5", className)}
    >
      <div className="space-y-2">
        <span className="block text-sm font-medium text-primary">
          Listing Type
        </span>
        <div
          role="group"
          aria-label="Listing type"
          className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-background p-1"
        >
          <button
            type="button"
            onClick={() => onDraftChange({ listingType: "" })}
            aria-pressed={draft.listingType === ""}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              draft.listingType === ""
                ? "bg-primary text-white shadow-2xs"
                : "text-secondary hover:text-primary"
            )}
          >
            All
          </button>
          {availableListingTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onDraftChange({ listingType: type as ListingType })}
              aria-pressed={draft.listingType === type}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                draft.listingType === type
                  ? "bg-primary text-white shadow-2xs"
                  : "text-secondary hover:text-primary"
              )}
            >
              {formatListingTypeLabel(type)}
            </button>
          ))}
        </div>
      </div>

      <Select
        label="Property Type"
        value={draft.propertyType}
        onChange={(event) =>
          onDraftChange({
            propertyType: event.target.value as "" | PropertyType,
          })
        }
        options={propertyTypeOptions}
      />

      <div className="space-y-3 border-t border-border pt-4">
        <p className="text-xs font-semibold tracking-wider text-secondary uppercase">
          Location
        </p>

        <Input
          label="Location"
          placeholder="City, state, address, or ZIP"
          maxLength={MAX_LOCATION_FILTER_LENGTH}
          value={draft.location}
          onChange={(event) => onDraftChange({ location: event.target.value })}
          error={errors.location}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <Input
              label="City"
              placeholder="e.g. Chennai"
              list={
                metadata && metadata.cities.length > 0
                  ? citiesListId
                  : undefined
              }
              maxLength={MAX_LOCATION_FILTER_LENGTH}
              value={draft.city}
              onChange={(event) => onDraftChange({ city: event.target.value })}
              error={errors.city}
            />
            {metadata && metadata.cities.length > 0 && (
              <datalist id={citiesListId}>
                {metadata.cities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            )}
          </div>

          <div>
            <Input
              label="State"
              placeholder="e.g. Tamil Nadu"
              list={
                metadata && metadata.states.length > 0
                  ? statesListId
                  : undefined
              }
              maxLength={MAX_LOCATION_FILTER_LENGTH}
              value={draft.state}
              onChange={(event) => onDraftChange({ state: event.target.value })}
              error={errors.state}
            />
            {metadata && metadata.states.length > 0 && (
              <datalist id={statesListId}>
                {metadata.states.map((state) => (
                  <option key={state} value={state} />
                ))}
              </datalist>
            )}
          </div>
        </div>

        <Input
          label="Postal Code"
          placeholder="e.g. 600001"
          maxLength={MAX_POSTAL_CODE_LENGTH}
          value={draft.postalCode}
          onChange={(event) => onDraftChange({ postalCode: event.target.value })}
          error={errors.postalCode}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold tracking-wider text-secondary uppercase">
            Price Range (INR)
          </p>
          {priceHint && <p className="text-xs text-secondary">{priceHint}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Price"
            type="number"
            inputMode="numeric"
            min={0}
            step="any"
            placeholder="0"
            value={draft.minPrice}
            onChange={(event) => onDraftChange({ minPrice: event.target.value })}
            error={errors.minPrice}
          />
          <Input
            label="Max Price"
            type="number"
            inputMode="numeric"
            min={0}
            step="any"
            placeholder="Any"
            value={draft.maxPrice}
            onChange={(event) => onDraftChange({ maxPrice: event.target.value })}
            error={errors.maxPrice}
          />
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold tracking-wider text-secondary uppercase">
            Area (sq ft)
          </p>
          {areaHint && <p className="text-xs text-secondary">{areaHint}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min Area"
            type="number"
            inputMode="numeric"
            min={0}
            step="any"
            placeholder="0"
            value={draft.minArea}
            onChange={(event) => onDraftChange({ minArea: event.target.value })}
            error={errors.minArea}
          />
          <Input
            label="Max Area"
            type="number"
            inputMode="numeric"
            min={0}
            step="any"
            placeholder="Any"
            value={draft.maxArea}
            onChange={(event) => onDraftChange({ maxArea: event.target.value })}
            error={errors.maxArea}
          />
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <p className="text-xs font-semibold tracking-wider text-secondary uppercase">
          Rooms &amp; Amenities
        </p>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Bedrooms"
            value={draft.bedrooms}
            onChange={(event) =>
              onDraftChange({ bedrooms: event.target.value })
            }
            options={bedroomOptions}
            error={errors.bedrooms}
          />

          <Select
            label="Bathrooms"
            value={draft.bathrooms}
            onChange={(event) =>
              onDraftChange({ bathrooms: event.target.value })
            }
            options={bathroomOptions}
            error={errors.bathrooms}
          />
        </div>

        <Input
          label="Amenities"
          placeholder="Parking, Lift, Security"
          helperText="Comma-separated (up to 10 amenities)"
          value={draft.amenities}
          onChange={(event) => onDraftChange({ amenities: event.target.value })}
          error={errors.amenities}
        />
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <Button
          type="submit"
          variant="primary"
          fullWidth
          leftIcon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        >
          Apply Filters
        </Button>
        <Button
          type="button"
          variant="outline"
          fullWidth
          onClick={onReset}
          disabled={!hasActiveFilters}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          Reset Filters
        </Button>
      </div>
    </form>
  );
};
