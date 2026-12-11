import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Eye,
  Home,
  Images,
  KeyRound,
  PlusCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Search and filter available listings",
    description:
      "Use keyword search, listing type toggles (Buy or Rent), location fields, price and area bounds, room counts, and amenities to narrow active properties.",
    icon: Search,
  },
  {
    step: "02",
    title: "Review details and property photos",
    description:
      "Inspect full property descriptions, specifications, amenities, address details, and photo galleries before deciding to visit.",
    icon: Images,
  },
  {
    step: "03",
    title: "Request a viewing appointment",
    description:
      "Submit a preferred date and time directly on an available listing page, either as a guest or signed in with your account.",
    icon: CalendarCheck,
  },
  {
    step: "04",
    title: "Coordinate via the dashboard",
    description:
      "Signed-in visitors track, reschedule, or cancel their requested appointments, while property owners confirm, reschedule, complete, or manage incoming requests.",
    icon: KeyRound,
  },
] as const;

const BUYER_TENANT_FEATURES = [
  "Filter public listings by Buy or Rent, property category (Apartment, House, Villa, Land, Commercial), city, state, postal code, price, area, bedrooms, bathrooms, and amenities.",
  "Sort matching results by newest, oldest, price, or area with URL-synchronized filter state and pagination.",
  "Inspect up to 4 property photos in an interactive gallery with enlarged viewer support.",
  "Book viewing appointments up to 90 days in advance as a guest or signed-in user.",
  "Track requested appointments, reschedule slots, or cancel with a reason from My Appointments when signed in.",
] as const;

const OWNER_FEATURES = [
  "Publish residential, land, or commercial listings with pricing in INR, area in square feet, specifications, location details, and up to 20 amenities.",
  "Upload up to 4 property images (JPEG, PNG, or WebP), reorder gallery order, set a cover photo, or remove images.",
  "Update listing availability across Available, Sold, Rented, and Inactive statuses without losing historical records.",
  "Review incoming viewing requests by status, date range, or property and confirm, reschedule, mark completed, or cancel appointments.",
  "Monitor property counts and appointment summaries from the Dashboard Overview.",
] as const;

const PLATFORM_VALUES = [
  {
    title: "Structured Listing Information",
    description:
      "Listings organize pricing, square footage, room counts, amenities, and location fields consistently so visitors can compare properties clearly.",
    icon: SlidersHorizontal,
  },
  {
    title: "Explicit Availability States",
    description:
      "Only listings marked Available appear in public search results, keeping discovery focused on properties that are currently open for viewing.",
    icon: Eye,
  },
  {
    title: "Direct Viewing Coordination",
    description:
      "Visitors and property owners follow a clear appointment workflow across Pending, Confirmed, Completed, and Cancelled states.",
    icon: CalendarCheck,
  },
  {
    title: "Account & Session Control",
    description:
      "Protected dashboard actions, ownership checks, and email-based password recovery help keep account and listing management scoped to the right user.",
    icon: ShieldCheck,
  },
] as const;

export const AboutPage = () => {
  useDocumentTitle("About | RealEstate Platform");

  return (
    <div className="bg-background pb-16">
      {/* Intro Hero */}
      <section className="border-b border-border bg-primary text-white">
        <Container className="py-14 sm:py-16 lg:py-20">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-100 uppercase">
              <Building2 className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
              <span>About RealEstate Platform</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Clear property discovery and viewing coordination in one place.
            </h1>

            <p className="text-base leading-relaxed text-slate-300">
              RealEstate Platform is a web marketplace built for browsing
              available residential, land, and commercial properties, publishing
              listings, and scheduling viewing appointments between prospective
              buyers, tenants, and property owners.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/properties">
                <Button
                  variant="secondary"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Browse Properties
                </Button>
              </Link>
              <Link to="/dashboard/properties/new">
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  List a Property
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <Container className="mt-12 space-y-14">
        {/* Platform Overview & Mission */}
        <section
          aria-labelledby="overview-mission-heading"
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        >
          <Card className="h-full">
            <CardHeader>
              <Badge variant="primary" className="mb-2">
                Platform Overview
              </Badge>
              <CardTitle id="overview-mission-heading">
                Built for practical property workflows
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-secondary">
              <p>
                RealEstate Platform connects public property search with an
                authenticated management dashboard. Visitors can explore active
                listings across apartments, houses, villas, land plots, and
                commercial spaces without needing an account first.
              </p>
              <p>
                Registered users gain a unified workspace to publish their own
                listings, maintain property photos and availability status, and
                manage both requested and incoming viewing appointments.
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <Badge variant="neutral" className="mb-2">
                Our Mission
              </Badge>
              <CardTitle>Straightforward search and scheduling</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-secondary">
              <p>
                Our goal is to keep property discovery and appointment
                coordination direct, structured, and easy to follow for both
                property seekers and owners.
              </p>
              <p>
                By focusing on accurate listing details, clear availability
                statuses, and step-by-step viewing confirmation, the platform
                reduces friction between finding a property and scheduling a
                visit.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* How It Works */}
        <section aria-labelledby="how-it-works-heading" className="space-y-6">
          <div className="max-w-2xl">
            <h2
              id="how-it-works-heading"
              className="text-2xl font-bold tracking-tight text-primary"
            >
              How the platform works
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-secondary">
              From finding an available property to confirming a viewing time.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="h-full">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-accent">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-bold tracking-wider text-secondary">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-primary">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-secondary">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Features for Buyers/Tenants & Owners */}
        <section
          aria-labelledby="platform-features-heading"
          className="space-y-6"
        >
          <div className="max-w-2xl">
            <h2
              id="platform-features-heading"
              className="text-2xl font-bold tracking-tight text-primary"
            >
              Designed for property seekers and owners
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-secondary">
              Every user account can both search listings to visit and publish
              properties of its own.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-accent">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <CardTitle>For Buyers &amp; Tenants</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {BUYER_TENANT_FEATURES.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-secondary"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-primary">
                    <Home className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <CardTitle>For Property Owners</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {OWNER_FEATURES.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-secondary"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Property Discovery & Viewing Appointments */}
        <section aria-labelledby="discovery-appointments-heading">
          <Card>
            <CardHeader>
              <CardTitle id="discovery-appointments-heading">
                Property Discovery and Viewing Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 text-sm leading-relaxed text-secondary md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-primary">
                  Public listing visibility
                </h3>
                <p>
                  Public search results and property detail pages display
                  listings currently marked <strong>Available</strong>. When an
                  owner marks a property as Sold, Rented, or Inactive, it is
                  removed from public search while remaining accessible in the
                  owner&apos;s dashboard.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-primary">
                  Appointment status lifecycle
                </h3>
                <p>
                  New viewing requests start as <strong>Pending</strong> until
                  the property owner confirms or reschedules. Rescheduling an
                  appointment returns it to <strong>Pending</strong> so both
                  parties stay aligned. Completed and Cancelled appointments
                  remain visible in dashboard history.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Platform Values */}
        <section aria-labelledby="platform-values-heading" className="space-y-6">
          <div className="max-w-2xl">
            <h2
              id="platform-values-heading"
              className="text-2xl font-bold tracking-tight text-primary"
            >
              Platform values
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-secondary">
              Core principles reflected across property search, listing
              management, and appointment scheduling.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <Card key={value.title} className="h-full">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-primary">
                      {value.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-secondary">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Bottom Calls to Action */}
        <section aria-label="Get started with RealEstate Platform">
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-800 bg-primary p-6 text-white shadow-sm sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Ready to explore or publish a listing?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Browse active properties across categories or sign in to create
                a new listing from your dashboard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/properties">
                <Button
                  variant="outline"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  Browse Properties
                </Button>
              </Link>
              <Link to="/dashboard/properties/new">
                <Button
                  variant="secondary"
                  size="lg"
                  leftIcon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
                >
                  List a Property
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
};
