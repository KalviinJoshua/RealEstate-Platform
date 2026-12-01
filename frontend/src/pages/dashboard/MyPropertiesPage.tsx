import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const MyPropertiesPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Listings
        </Badge>
        <CardTitle>My Properties</CardTitle>
        <CardDescription>
          Owner property listing management will be implemented in a future
          phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Backed by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            GET /api/properties/my-properties
          </code>
          .
        </p>
      </CardContent>
    </Card>
  );
};
