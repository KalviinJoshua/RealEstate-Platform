import { useParams } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";

export const PropertyDetailPage = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <Container className="py-12">
      <Card>
        <CardHeader>
          <Badge variant="primary" className="mb-2">
            Property Details
          </Badge>
          <CardTitle>Property Listing</CardTitle>
          <CardDescription>
            Full property details, gallery, and viewing booking form will be
            implemented in an upcoming phase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-secondary">
            Listing ID:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
              {id ?? "unknown"}
            </code>
          </p>
        </CardContent>
      </Card>
    </Container>
  );
};
