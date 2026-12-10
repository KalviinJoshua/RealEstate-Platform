import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarCheck,
  Home,
  Landmark,
  MapPin,
  PlusCircle,
  Search,
  SlidersHorizontal,
  Trees,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  Card,
  CardContent,
  CardSkeleton,
  Container,
  EmptyState,
  ErrorState,
} from "../../components/common/index.ts";
import { PropertyCard } from "../../components/property/index.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import {
  PROPERTY_TYPES,
  type ListingType,
  type Property,
  type PropertyType,
} from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatPropertyTypeLabel,
  getSafePropertyApiErrorMessage,
} from "../../utils/propertyFormat.ts";
import {
  buildSearchParamsFromFilters,
  MAX_LOCATION_FILTER_LENGTH,
} from "../../utils/propertyQueryParams.ts";

const CATEGORY_CARDS: readonly {
  type: PropertyType;
  label: string;
  description: string;
  icon: typeof Building2;
}[] = [
  {
    type: "apartment",
    label: "Apartments",
    description: "Urban residences and modern multi-unit flats.",
    icon: Building2,
  },
  {
    type: "house",
    label: "Houses",
    description: "Independent single-family and town residences.",
    icon: Home,
  },
  {
    type: "villa",
    label: "Villas",
    description: "Spacious private homes with generous grounds.",
    icon: Landmark,
  },
  {
    type: "land",
    label: "Land",
    description: "Residential, agricultural, and development plots.",
    icon: Trees,
  },
  {
    type: "commercial",
    label: "Commercial",
    description: "Offices, retail storefronts, and workspaces.",
    icon: Briefcase,
  },
];

const PLATFORM_CAPABILITIES = [
  {
    icon: Search,
    title: "Browse available properties",
    description:
      "Explore active residential, land, and commercial listings across cities with transparent pricing and key specifications.",
  },
  {
    icon: SlidersHorizontal,
    title: "Search using detailed filters",
    description:
      "Narrow results by listing type, property category, location, price range, square footage, rooms, and amenities.",
  },
  {
    icon: CalendarCheck,
    title: "Request property viewings",
    description:
      "Schedule in-person or guided property tours directly on listings that fit your criteria.",
  },
  {
    icon: Building2,
    title: "Manage your own property listings",
    description:
      "Publish available properties, upload listing photography, and coordinate incoming viewing requests.",
  },
] as const;

export const HomePage = () => {
  const navigate = useNavigate();

  const [listingType, setListingType] = useState<"" | ListingType>("");
  const [locationQuery, setLocationQuery] = useState("");
  const [propertyType, setPropertyType] = useState<"" | PropertyType>("");

  const [latestProperties, setLatestProperties] = useState<Property[]>([]);
  const [isLoadingLatest, setIsLoadingLatest] = useState(true);
  const [latestError, setLatestError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const requestIdRef = useRef(0);
  const locationInputId = useId();
  const propertyTypeSelectId = useId();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "RealEstate Platform | Find Your Perfect Home";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoadingLatest(true);
    setLatestError(null);

    propertyService
      .getProperties(
        {
          sort: "newest",
          limit: 6,
          page: 1,
        },
        { signal: controller.signal }
      )
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setLatestProperties(response.properties);
      })
      .catch((error: unknown) => {
        if (requestIdRef.current !== requestId || isRequestCanceled(error)) {
          return;
        }
        setLatestError(
          getSafePropertyApiErrorMessage(
            error,
            "Unable to load the latest properties right now."
          )
        );
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoadingLatest(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [retryCount]);

  const handleHeroSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedLocation = locationQuery.trim().replace(/\s+/g, " ");

    const params = buildSearchParamsFromFilters({
      ...(listingType ? { listingType } : {}),
      ...(trimmedLocation ? { location: trimmedLocation } : {}),
      ...(propertyType ? { propertyType } : {}),
    });

    const queryString = params.toString();
    navigate(queryString ? `/properties?${queryString}` : "/properties");
  };

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative border-b border-border bg-primary text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/35 to-transparent"
        />

        <Container className="relative py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-100 uppercase">
              <Building2 className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
              <span>Residential &amp; Commercial Marketplace</span>
            </p>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Find your perfect home.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Search available apartments, houses, villas, land, and commercial
              spaces across cities with transparent pricing and direct viewing
              scheduling.
            </p>
          </div>

          <form
            onSubmit={handleHeroSearch}
            aria-label="Property search"
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-border bg-surface p-4 text-primary shadow-xl sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
              <div
                role="group"
                aria-label="Select listing type"
                className="inline-flex rounded-lg border border-border bg-background p-1"
              >
                {(
                  [
                    { value: "", label: "All" },
                    { value: "sale", label: "Buy" },
                    { value: "rent", label: "Rent" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setListingType(option.value)}
                    aria-pressed={listingType === option.value}
                    className={cn(
                      "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      listingType === option.value
                        ? "bg-primary text-white shadow-2xs"
                        : "text-secondary hover:text-primary"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <Link
                to="/properties"
                className="text-xs font-semibold text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Open advanced filters
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <label
                  htmlFor={locationInputId}
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-secondary uppercase"
                >
                  Location
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-secondary"
                    aria-hidden="true"
                  />
                  <input
                    id={locationInputId}
                    type="text"
                    maxLength={MAX_LOCATION_FILTER_LENGTH}
                    value={locationQuery}
                    onChange={(event) => setLocationQuery(event.target.value)}
                    placeholder="City, state, address, or postal code"
                    className="block h-11 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-primary placeholder:text-secondary transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor={propertyTypeSelectId}
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-secondary uppercase"
                >
                  Property Type
                </label>
                <select
                  id={propertyTypeSelectId}
                  value={propertyType}
                  onChange={(event) =>
                    setPropertyType(event.target.value as "" | PropertyType)
                  }
                  className="block h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                >
                  <option value="">All Property Types</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {formatPropertyTypeLabel(type)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                  className="h-11"
                >
                  Search
                </Button>
              </div>
            </div>
          </form>
        </Container>
      </section>

      {/* Property Categories */}
      <section className="border-b border-border bg-surface py-14 sm:py-16">
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-primary">
                Browse by property type
              </h2>
              <p className="mt-1.5 text-sm text-secondary">
                Jump straight to the category that matches your search.
              </p>
            </div>
            <Link
              to="/properties"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              <span>Explore all listings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {CATEGORY_CARDS.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.type}
                  to={`/properties?propertyType=${encodeURIComponent(category.type)}`}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-background/60 p-5 transition-all hover:border-accent/40 hover:bg-surface hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-primary">
                      {category.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-secondary">
                      {category.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                    <span>View {category.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Latest Properties */}
      <section className="py-14 sm:py-16">
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-primary">
                Latest properties
              </h2>
              <p className="mt-1.5 text-sm text-secondary">
                Recently published available listings across the marketplace.
              </p>
            </div>

            <Link to="/properties" className="self-start sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                View All Properties
              </Button>
            </Link>
          </div>

          <div className="mt-8">
            {isLoadingLatest ? (
              <div
                aria-busy="true"
                aria-label="Loading latest properties"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : latestError ? (
              <ErrorState
                title="Unable to load latest properties"
                message={latestError}
                onRetry={() => setRetryCount((count) => count + 1)}
              />
            ) : latestProperties.length === 0 ? (
              <EmptyState
                icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
                title="No available properties yet"
                description="There are currently no available listings published. Property owners can add a listing to get started."
                action={
                  <Link to="/dashboard/properties/new">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      List a Property
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {latestProperties.map((property) => (
                  <PropertyCard key={property._id} property={property} />
                ))}
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* Why Choose Us */}
      <section className="border-t border-border bg-surface py-14 sm:py-16">
        <Container>
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-primary">
              Why choose RealEstate Platform
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary sm:text-base">
              Built for clarity from property discovery through viewing
              coordination and listing management.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="h-full">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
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
        </Container>
      </section>

      {/* Property Owner CTA */}
      <section className="border-t border-border bg-background py-14 sm:py-16">
        <Container>
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-800 bg-primary p-8 text-white shadow-sm sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Have a property to sell or rent?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Create a listing with detailed specifications and photos, then
                manage incoming viewing requests directly from your dashboard.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <Link to="/dashboard/properties/new">
                <Button
                  variant="secondary"
                  size="lg"
                  leftIcon={
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  List Your Property
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
};
