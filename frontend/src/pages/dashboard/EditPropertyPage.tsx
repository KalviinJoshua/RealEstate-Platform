import { useParams } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const EditPropertyPage = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Edit Listing
        </Badge>
        <CardTitle>Edit Property</CardTitle>
        <CardDescription>
          Property editing and image reordering will be implemented in a future
          phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Editing listing ID:{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            {id ?? "unknown"}
          </code>
        </p>
      </CardContent>
    </Card>
  );
};
