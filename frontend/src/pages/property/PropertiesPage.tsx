import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";

export const PropertiesPage = () => {
  return (
    <Container className="py-12">
      <Card>
        <CardHeader>
          <Badge variant="primary" className="mb-2">
            Marketplace
          </Badge>
          <CardTitle>Browse Properties</CardTitle>
          <CardDescription>
            Property search, filtering, sorting, and pagination will be
            implemented here in the next phase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-secondary">
            Connected to MainLayout and backed by{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
              GET /api/properties
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
              GET /api/properties/filters
            </code>
            .
          </p>
        </CardContent>
      </Card>
    </Container>
  );
};
