import {
  Bath,
  BedDouble,
  Building2,
  CheckCircle2,
  Maximize2,
  Tag,
  User,
} from "lucide-react";
import type { Property } from "../../types/property.ts";
import {
  formatListingTypeLabel,
  formatPropertyArea,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getPropertyOwnerName,
} from "../../utils/propertyFormat.ts";
import { Card, CardContent, CardHeader, CardTitle } from "../common/index.ts";

export interface PropertySpecificationsProps {
  property: Property;
}

export const PropertySpecifications = ({
  property,
}: PropertySpecificationsProps) => {
  const ownerName = getPropertyOwnerName(property);

  const showBedrooms =
    typeof property.bedrooms === "number" &&
    Number.isFinite(property.bedrooms) &&
    (property.propertyType !== "land" || property.bedrooms > 0);

  const showBathrooms =
    typeof property.bathrooms === "number" &&
    Number.isFinite(property.bathrooms) &&
    (property.propertyType !== "land" || property.bathrooms > 0);

  const specItems: Array<{
    label: string;
    value: string;
    icon: typeof Building2;
  }> = [
    {
      label: "Property Type",
      value: formatPropertyTypeLabel(property.propertyType),
      icon: Building2,
    },
    {
      label: "Listing Type",
      value: formatListingTypeLabel(property.listingType),
      icon: Tag,
    },
    {
      label: "Total Area",
      value: formatPropertyArea(property.area),
      icon: Maximize2,
    },
    ...(showBedrooms
      ? [
          {
            label: "Bedrooms",
            value: String(property.bedrooms),
            icon: BedDouble,
          },
        ]
      : []),
    ...(showBathrooms
      ? [
          {
            label: "Bathrooms",
            value: String(property.bathrooms),
            icon: Bath,
          },
        ]
      : []),
    {
      label: "Status",
      value: formatPropertyStatusLabel(property.status),
      icon: CheckCircle2,
    },
    ...(ownerName
      ? [
          {
            label: "Listed By",
            value: ownerName,
            icon: User,
          },
        ]
      : []),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Property Specifications</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {specItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-accent">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary break-words">
                    {item.value}
                  </dd>
                </div>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
};
