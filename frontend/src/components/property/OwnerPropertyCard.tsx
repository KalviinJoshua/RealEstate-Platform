import { useState } from "react";
import {
  Building2,
  Calendar,
  Edit3,
  ExternalLink,
  ImageIcon,
  MapPin,
  Maximize2,
  Power,
  RotateCcw,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Property, PropertyStatus } from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatListingTypeLabel,
  formatPropertyArea,
  formatPropertyLocation,
  formatPropertyPrice,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getSafeImageUrl,
} from "../../utils/propertyFormat.ts";
import { Badge, Button, type BadgeVariant } from "../common/index.ts";

export interface OwnerPropertyCardProps {
  property: Property;
  onRequestDeactivate: (property: Property) => void;
  onReactivate?: (property: Property) => void;
  isMutating?: boolean;
  className?: string;
}

const STATUS_BADGE_VARIANT: Record<PropertyStatus, BadgeVariant> = {
  available: "success",
  sold: "primary",
  rented: "warning",
  inactive: "neutral",
};

const formatDateShort = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

export const OwnerPropertyCard = ({
  property,
  onRequestDeactivate,
  onReactivate,
  isMutating = false,
  className,
}: OwnerPropertyCardProps) => {
  const rawCoverUrl = property.images?.[0]?.url ?? null;
  const safeCoverUrl = getSafeImageUrl(rawCoverUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(safeCoverUrl && failedUrl !== safeCoverUrl);
  const propertyTypeLabel = formatPropertyTypeLabel(property.propertyType);
  const listingTypeLabel = formatListingTypeLabel(property.listingType);
  const statusLabel = formatPropertyStatusLabel(property.status);
  const locationLabel = formatPropertyLocation(property.location);

  const editPath = `/dashboard/properties/${encodeURIComponent(property._id)}/edit`;
  const publicPath = `/properties/${encodeURIComponent(property._id)}`;
  const isAvailable = property.status === "available";
  const isInactive = property.status === "inactive";

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-sm",
        className
      )}
    >
      <div className="flex flex-col sm:flex-row">
        {/* Cover Thumbnail */}
        <div className="relative aspect-[16/10] w-full shrink-0 bg-slate-100 sm:aspect-auto sm:w-48">
          {showImage && safeCoverUrl ? (
            <img
              src={safeCoverUrl}
              alt={`${property.title} cover`}
              loading="lazy"
              decoding="async"
              onError={() => setFailedUrl(safeCoverUrl)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/70 px-3 text-center">
              <Building2 className="h-6 w-6 text-secondary" aria-hidden="true" />
              <span className="text-xs font-medium text-secondary">
                {propertyTypeLabel}
              </span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <Badge variant={STATUS_BADGE_VARIANT[property.status]}>
              {statusLabel}
            </Badge>
          </div>
        </div>

        {/* Details & Actions */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-secondary">
                  <span>{propertyTypeLabel}</span>
                  <span aria-hidden="true">&bull;</span>
                  <span>{listingTypeLabel}</span>
                </div>
                <h3 className="mt-0.5 truncate text-base font-semibold text-primary">
                  <Link
                    to={editPath}
                    className="rounded hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {property.title}
                  </Link>
                </h3>
              </div>

              <p className="shrink-0 text-base font-bold text-primary">
                {formatPropertyPrice(property.price)}
              </p>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-secondary">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{locationLabel}</span>
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-secondary">
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{formatPropertyArea(property.area)}</span>
              </span>

              <span className="inline-flex items-center gap-1">
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {property.images.length} / 4{" "}
                  {property.images.length === 1 ? "image" : "images"}
                </span>
              </span>

              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Updated {formatDateShort(property.updatedAt)}</span>
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
            <Link to={editPath}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Edit3 className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Edit Property
              </Button>
            </Link>

            {isAvailable ? (
              <Link to={publicPath}>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  View Public Listing
                </Button>
              </Link>
            ) : (
              <span className="px-2 text-xs text-secondary">
                Not publicly listed ({statusLabel.toLowerCase()})
              </span>
            )}

            <div className="ml-auto flex items-center gap-2">
              {!isInactive ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => onRequestDeactivate(property)}
                  leftIcon={<Power className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="text-error hover:bg-red-50 hover:text-error"
                >
                  Deactivate Property
                </Button>
              ) : (
                onReactivate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => onReactivate(property)}
                    leftIcon={
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    }
                  >
                    Set Available
                  </Button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
