import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  MapPin,
  User,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AppointmentBookingForm } from "../../components/appointment/index.ts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "../../components/common/index.ts";
import {
  PropertyAmenities,
  PropertyCard,
  PropertyGallery,
  PropertyLocationDetails,
  PropertySpecifications,
} from "../../components/property/index.ts";
import { isApiRequestError, isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Property } from "../../types/property.ts";
import {
  formatExactPriceINR,
  formatFullAddress,
  formatListingTypeLabel,
  formatPropertyPrice,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getPropertyOwnerId,
  getPropertyOwnerName,
  getSafePropertyApiErrorMessage,
  isValidMongoObjectId,
} from "../../utils/propertyFormat.ts";

const ONE_CRORE = 10_000_000;

export const PropertyDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const trimmedId = id?.trim() ?? "";
  const isValidId = isValidMongoObjectId(trimmedId);

  const [property, setProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidId);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [relatedProperties, setRelatedProperties] = useState<Property[]>([]);

  const propertyRequestIdRef = useRef(0);
  const relatedRequestIdRef = useRef(0);

  // Restore document title on unmount and reflect loaded property title when available.
  useEffect(() => {
    const previousTitle = document.title;
    if (property?.title) {
      document.title = `${property.title} | RealEstate Platform`;
    } else if (!isValidId || isNotFound) {
      document.title = "Property Unavailable | RealEstate Platform";
    } else {
      document.title = "Property Details | RealEstate Platform";
    }

    return () => {
      document.title = previousTitle;
    };
  }, [property?.title, isValidId, isNotFound]);

  // Fetch primary property details when the route ID is a valid MongoDB ObjectId.
  useEffect(() => {
    setProperty(null);
    setRelatedProperties([]);
    setIsNotFound(false);
    setError(null);

    if (!isValidId) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const requestId = propertyRequestIdRef.current + 1;
    propertyRequestIdRef.current = requestId;
    setIsLoading(true);

    propertyService
      .getPropertyById(trimmedId, { signal: controller.signal })
      .then((response) => {
        if (propertyRequestIdRef.current !== requestId) {
          return;
        }
        setProperty(response.property);
      })
      .catch((err: unknown) => {
        if (
          propertyRequestIdRef.current !== requestId ||
          isRequestCanceled(err)
        ) {
          return;
        }

        if (isApiRequestError(err) && err.status === 404) {
          setIsNotFound(true);
          return;
        }

        setError(
          getSafePropertyApiErrorMessage(
            err,
            "Unable to load property details right now."
          )
        );
      })
      .finally(() => {
        if (propertyRequestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [trimmedId, isValidId, retryTick]);

  // Fetch up to 4 related available properties after main property loads.
  useEffect(() => {
    if (!property) {
      setRelatedProperties([]);
      return;
    }

    const controller = new AbortController();
    const requestId = relatedRequestIdRef.current + 1;
    relatedRequestIdRef.current = requestId;

    propertyService
      .getProperties(
        {
          propertyType: property.propertyType,
          listingType: property.listingType,
          limit: 5,
          page: 1,
        },
        { signal: controller.signal }
      )
      .then((response) => {
        if (relatedRequestIdRef.current !== requestId) {
          return;
        }
        const filtered = response.properties
          .filter((item) => item._id !== property._id)
          .slice(0, 4);
        setRelatedProperties(filtered);
      })
      .catch((err: unknown) => {
        if (
          relatedRequestIdRef.current !== requestId ||
          isRequestCanceled(err)
        ) {
          return;
        }
        setRelatedProperties([]);
      });

    return () => {
      controller.abort();
    };
  }, [property]);

  if (!isValidId) {
    return (
      <Container className="py-12">
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title="Invalid property link"
          description="The requested property identifier is not valid. Browse available listings to find active properties."
          action={
            <Link to="/properties">
              <Button
                variant="primary"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Browse Properties
              </Button>
            </Link>
          }
        />
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container className="py-8 sm:py-10">
        <div
          aria-busy="true"
          aria-label="Loading property details"
          className="space-y-6"
        >
          <LoadingSkeleton className="h-5 w-64" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7 xl:col-span-8">
              <LoadingSkeleton className="aspect-[16/9] w-full rounded-2xl" />
              <LoadingSkeleton className="h-28 w-full rounded-xl" />
              <LoadingSkeleton className="h-48 w-full rounded-xl" />
            </div>
            <div className="lg:col-span-5 xl:col-span-4">
              <LoadingSkeleton className="h-[460px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      </Container>
    );
  }

  if (isNotFound) {
    return (
      <Container className="py-12">
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title="Property unavailable"
          description="This property listing does not exist or is no longer available on the marketplace."
          action={
            <Link to="/properties">
              <Button
                variant="primary"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Browse Properties
              </Button>
            </Link>
          }
        />
      </Container>
    );
  }

  if (error || !property) {
    return (
      <Container className="py-12">
        <div className="mx-auto max-w-xl space-y-4">
          <ErrorState
            title="Unable to load property"
            message={
              error ?? "We could not load this property listing right now."
            }
            onRetry={() => setRetryTick((tick) => tick + 1)}
          />
          <div className="text-center">
            <Link
              to="/properties"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Browse Properties</span>
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  const ownerId = getPropertyOwnerId(property);
  const ownerName = getPropertyOwnerName(property);
  const exactPrice = formatExactPriceINR(property.price);
  const compactPrice =
    property.price >= ONE_CRORE ? formatPropertyPrice(property.price) : null;

  return (
    <div className="min-h-screen bg-background pb-16">
      <Container className="py-6 sm:py-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-secondary sm:text-sm">
            <li>
              <Link
                to="/"
                className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <Link
                to="/properties"
                className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Browse Properties
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li
              aria-current="page"
              className="min-w-0 max-w-full truncate text-primary sm:max-w-md"
            >
              {property.title}
            </li>
          </ol>
        </nav>

        {/* Main Content + Booking Sidebar */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Property Information Column */}
          <div className="min-w-0 space-y-6 lg:col-span-7 xl:col-span-8">
            <PropertyGallery
              key={property._id}
              images={property.images}
              title={property.title}
              propertyType={property.propertyType}
            />

            {/* Title, Location, Price Overview */}
            <Card>
              <CardContent className="space-y-4 p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    {formatListingTypeLabel(property.listingType)}
                  </Badge>
                  <Badge variant="neutral">
                    {formatPropertyTypeLabel(property.propertyType)}
                  </Badge>
                  <Badge
                    variant={
                      property.status === "available" ? "success" : "neutral"
                    }
                  >
                    {formatPropertyStatusLabel(property.status)}
                  </Badge>
                </div>

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-1.5">
                    <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl break-words">
                      {property.title}
                    </h1>
                    <p className="flex items-start gap-1.5 text-sm text-secondary">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span>{formatFullAddress(property.location)}</span>
                    </p>
                  </div>

                  <div className="shrink-0 border-t border-border pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
                    <p className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                      {exactPrice}
                    </p>
                    {compactPrice && (
                      <p className="mt-0.5 text-xs font-medium text-secondary">
                        {compactPrice}
                      </p>
                    )}
                  </div>
                </div>

                {ownerName && (
                  <div className="flex items-start gap-2 border-t border-border pt-3 text-sm text-secondary">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0 break-words">
                      Listed by{" "}
                      <strong className="font-semibold text-primary">
                        {ownerName}
                      </strong>
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            <PropertySpecifications property={property} />

            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>Property Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-secondary break-words sm:text-base">
                  {property.description}
                </p>
              </CardContent>
            </Card>

            <PropertyAmenities amenities={property.amenities} />

            <PropertyLocationDetails location={property.location} />
          </div>

          {/* Right Appointment Booking Sidebar */}
          <aside
            aria-label="Appointment booking"
            className="lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4"
          >
            <AppointmentBookingForm
              key={property._id}
              propertyId={property._id}
              propertyTitle={property.title}
              propertyOwnerId={ownerId}
              propertyStatus={property.status}
            />
          </aside>
        </div>

        {/* Related Properties */}
        {relatedProperties.length > 0 && (
          <section
            aria-labelledby="related-properties-heading"
            className="mt-14 border-t border-border pt-10"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2
                  id="related-properties-heading"
                  className="text-xl font-bold tracking-tight text-primary sm:text-2xl"
                >
                  Similar properties
                </h2>
                <p className="mt-1 text-sm text-secondary">
                  Other available{" "}
                  {formatPropertyTypeLabel(property.propertyType).toLowerCase()}{" "}
                  listings{" "}
                  {property.listingType === "rent" ? "for rent" : "for sale"}.
                </p>
              </div>

              <Link
                to={`/properties?propertyType=${encodeURIComponent(property.propertyType)}&listingType=${encodeURIComponent(property.listingType)}`}
                className="text-sm font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                View all matching listings
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProperties.map((related) => (
                <PropertyCard key={related._id} property={related} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </div>
  );
};
