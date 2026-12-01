import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const CreatePropertyPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          New Listing
        </Badge>
        <CardTitle>Add Property</CardTitle>
        <CardDescription>
          Property creation and ImageKit upload workflow will be implemented in
          a future phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Backed by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            POST /api/properties
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            POST /api/properties/:id/images
          </code>
          .
        </p>
      </CardContent>
    </Card>
  );
};
