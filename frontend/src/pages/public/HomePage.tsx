import { ArrowRight, Building2, CalendarCheck, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Container,
} from "../../components/common/index.ts";

const PLATFORM_HIGHLIGHTS = [
  {
    icon: Search,
    title: "Structured Property Discovery",
    description:
      "Filter available properties by location, property type, listing type, budget, area, and amenities.",
  },
  {
    icon: CalendarCheck,
    title: "Viewing Appointments",
    description:
      "Request property viewings as a guest or authenticated user and track status updates end-to-end.",
  },
  {
    icon: ShieldCheck,
    title: "Owner Listing Management",
    description:
      "Publish listings, manage property imagery, and respond to incoming viewing requests from one workspace.",
  },
] as const;

export const HomePage = () => {
  return (
    <div>
      <section className="border-b border-border bg-surface py-16 sm:py-24">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="primary" className="mb-4">
              RealEstate Platform
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-5xl">
              Discover Verified Properties &amp; Schedule Viewings Seamlessly
            </h1>
            <p className="mt-4 text-base leading-relaxed text-secondary sm:text-lg">
              A modern real estate marketplace connecting buyers, renters, and
              property owners with transparent listings and structured viewing
              workflows.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/properties">
                <Button
                  variant="secondary"
                  size="lg"
                  rightIcon={
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  Browse Properties
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button
                  variant="outline"
                  size="lg"
                  leftIcon={
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  Owner Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <div className="grid gap-6 md:grid-cols-3">
            {PLATFORM_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title}>
                  <CardContent className="space-y-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-semibold text-primary">
                      {item.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-secondary">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </Container>
      </section>
    </div>
  );
};
