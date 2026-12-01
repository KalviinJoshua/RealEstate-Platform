import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";

export const AboutPage = () => {
  return (
    <Container className="py-12">
      <Card>
        <CardHeader>
          <Badge variant="neutral" className="mb-2">
            About
          </Badge>
          <CardTitle>About RealEstate Platform</CardTitle>
          <CardDescription>
            Platform overview and marketplace standards.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-secondary">
            This page is connected to the public layout and will present
            marketplace details in an upcoming phase.
          </p>
        </CardContent>
      </Card>
    </Container>
  );
};
