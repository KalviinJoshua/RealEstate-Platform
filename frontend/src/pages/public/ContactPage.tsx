import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";

export const ContactPage = () => {
  return (
    <Container className="py-12">
      <Card>
        <CardHeader>
          <Badge variant="neutral" className="mb-2">
            Support
          </Badge>
          <CardTitle>Contact Us</CardTitle>
          <CardDescription>
            Reach out to the RealEstate Platform team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-secondary">
            Contact workflows will be added in a subsequent frontend phase.
          </p>
        </CardContent>
      </Card>
    </Container>
  );
};
