import { useState } from "react";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  MapPin,
  Maximize2,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Property } from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatListingTypeLabel,
  formatPropertyArea,
  formatPropertyLocation,
  formatPropertyPrice,
  formatPropertyTypeLabel,
  getPropertyOwnerName,
  getSafeImageUrl,
} from "../../utils/propertyFormat.ts";

export interface PropertyCardProps {
  property: Property;
  className?: string;
}

export const PropertyCard = ({ property, className }: PropertyCardProps) => {
  const rawFirstImage = property.images?.[0]?.url ?? null;
  const safeImageUrl = getSafeImageUrl(rawFirstImage);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(safeImageUrl && failedUrl !== safeImageUrl);
  const propertyTypeLabel = formatPropertyTypeLabel(property.propertyType);
  const listingTypeLabel = formatListingTypeLabel(property.listingType);
  const locationLabel = formatPropertyLocation(property.location);
  const ownerName = getPropertyOwnerName(property);
  const detailPath = `/properties/${encodeURIComponent(property._id)}`;

  const showBedrooms =
    typeof property.bedrooms === "number" &&
    Number.isFinite(property.bedrooms) &&
    (property.propertyType !== "land" || property.bedrooms > 0);

  const showBathrooms =
    typeof property.bathrooms === "number" &&
    Number.isFinite(property.bathrooms) &&
    (property.propertyType !== "land" || property.bathrooms > 0);

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xs",
        "transition-shadow duration-200 hover:shadow-md",
        className
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {showImage && safeImageUrl ? (
          <img
            src={safeImageUrl}
            alt={`${property.title} — ${propertyTypeLabel} in ${locationLabel}`}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(safeImageUrl)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div
            aria-label={`${propertyTypeLabel} image unavailable`}
            className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 px-4 text-center"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-secondary shadow-2xs">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-secondary">
              {propertyTypeLabel}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-xs",
              property.listingType === "rent"
                ? "bg-accent text-white"
                : "bg-primary text-white"
            )}
          >
            {listingTypeLabel}
          </span>

          <span className="inline-flex items-center rounded-full border border-border/80 bg-surface/95 px-2.5 py-1 text-xs font-medium text-primary shadow-xs">
            {propertyTypeLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-bold tracking-tight text-primary">
            {formatPropertyPrice(property.price)}
          </p>
        </div>

        <h3 className="mt-1.5 text-base font-semibold leading-snug text-primary">
          <Link
            to={detailPath}
            className="line-clamp-1 rounded-sm transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {property.title}
          </Link>
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-secondary">
          <MapPin className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
          <span className="line-clamp-1">{locationLabel}</span>
        </p>

        <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3.5 text-xs font-medium text-secondary">
          <div className="inline-flex items-center gap-1.5">
            <dt className="sr-only">Area</dt>
            <Maximize2 className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
            <dd>{formatPropertyArea(property.area)}</dd>
          </div>

          {showBedrooms && (
            <div className="inline-flex items-center gap-1.5">
              <dt className="sr-only">Bedrooms</dt>
              <BedDouble className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
              <dd>
                {property.bedrooms} {property.bedrooms === 1 ? "Bed" : "Beds"}
              </dd>
            </div>
          )}

          {showBathrooms && (
            <div className="inline-flex items-center gap-1.5">
              <dt className="sr-only">Bathrooms</dt>
              <Bath className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
              <dd>
                {property.bathrooms}{" "}
                {property.bathrooms === 1 ? "Bath" : "Baths"}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {ownerName ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-secondary">
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{ownerName}</span>
            </span>
          ) : (
            <span />
          )}

          <Link
            to={detailPath}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
};
