import { MapPin } from "lucide-react";
import type { PropertyLocation } from "../../types/property.ts";
import { Card, CardContent, CardHeader, CardTitle } from "../common/index.ts";

export interface PropertyLocationDetailsProps {
  location: PropertyLocation;
}

export const PropertyLocationDetails = ({
  location,
}: PropertyLocationDetailsProps) => {
  const entries = [
    { label: "Street Address", value: location.address },
    { label: "City", value: location.city },
    { label: "State", value: location.state },
    { label: "Postal Code", value: location.postalCode },
  ].filter((entry) => Boolean(entry.value?.trim()));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Location Details</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {entries.map((entry) => (
            <div key={entry.label} className="space-y-0.5">
              <dt className="text-xs font-medium text-secondary">
                {entry.label}
              </dt>
              <dd className="text-sm font-medium text-primary break-words">
                {entry.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
};
