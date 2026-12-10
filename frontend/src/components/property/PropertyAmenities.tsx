import { Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../common/index.ts";

export interface PropertyAmenitiesProps {
  amenities: string[];
}

export const PropertyAmenities = ({ amenities }: PropertyAmenitiesProps) => {
  const cleanedAmenities = amenities
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Amenities</CardTitle>
      </CardHeader>
      <CardContent>
        {cleanedAmenities.length === 0 ? (
          <p className="text-sm text-secondary">
            No specific amenities have been listed for this property.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {cleanedAmenities.map((amenity, index) => (
              <li
                key={`${amenity}-${index}`}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 px-3.5 py-2.5 text-sm text-primary"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-50 text-success">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 break-words">{amenity}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
