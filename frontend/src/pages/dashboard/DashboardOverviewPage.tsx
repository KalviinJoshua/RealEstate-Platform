import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Edit3,
  EyeOff,
  Home,
  KeyRound,
  PlusCircle,
  Tag,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  type BadgeVariant,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Property, PropertyStatus } from "../../types/property.ts";
import {
  formatListingTypeLabel,
  formatPropertyLocation,
  formatPropertyPrice,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getSafePropertyApiErrorMessage,
} from "../../utils/propertyFormat.ts";

interface PropertyStatsCounts {
  total: number;
  available: number;
  sold: number;
  rented: number;
  inactive: number;
}

const EMPTY_COUNTS: PropertyStatsCounts = {
  total: 0,
  available: 0,
  sold: 0,
  rented: 0,
  inactive: 0,
};

const STATUS_BADGE_VARIANT: Record<PropertyStatus, BadgeVariant> = {
  available: "success",
  sold: "primary",
  rented: "warning",
  inactive: "neutral",
};

export const DashboardOverviewPage = () => {
  const { user } = useAuth();

  const [counts, setCounts] = useState<PropertyStatsCounts>(EMPTY_COUNTS);
  const [recentProperties, setRecentProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Dashboard Overview | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    Promise.all([
      propertyService.getMyProperties(
        { sort: "newest", limit: 5, page: 1 },
        { signal: controller.signal }
      ),
      propertyService.getMyProperties(
        { status: "available", limit: 1, page: 1 },
        { signal: controller.signal }
      ),
      propertyService.getMyProperties(
        { status: "sold", limit: 1, page: 1 },
        { signal: controller.signal }
      ),
      propertyService.getMyProperties(
        { status: "rented", limit: 1, page: 1 },
        { signal: controller.signal }
      ),
      propertyService.getMyProperties(
        { status: "inactive", limit: 1, page: 1 },
        { signal: controller.signal }
      ),
    ])
      .then(([allRes, availableRes, soldRes, rentedRes, inactiveRes]) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setCounts({
          total: allRes.pagination.totalRecords,
          available: availableRes.pagination.totalRecords,
          sold: soldRes.pagination.totalRecords,
          rented: rentedRes.pagination.totalRecords,
          inactive: inactiveRes.pagination.totalRecords,
        });
        setRecentProperties(allRes.properties);
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== requestId || isRequestCanceled(err)) {
          return;
        }
        setError(
          getSafePropertyApiErrorMessage(
            err,
            "Unable to load your property dashboard summary."
          )
        );
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [retryTick]);

  const statCards = [
    {
      label: "Total Properties",
      value: counts.total,
      icon: Building2,
      to: "/dashboard/properties",
      accentClass: "bg-slate-100 text-primary",
    },
    {
      label: "Available",
      value: counts.available,
      icon: CheckCircle2,
      to: "/dashboard/properties?status=available",
      accentClass: "bg-green-50 text-success",
    },
    {
      label: "Sold",
      value: counts.sold,
      icon: Tag,
      to: "/dashboard/properties?status=sold",
      accentClass: "bg-blue-50 text-accent",
    },
    {
      label: "Rented",
      value: counts.rented,
      icon: KeyRound,
      to: "/dashboard/properties?status=rented",
      accentClass: "bg-amber-50 text-warning",
    },
    {
      label: "Inactive",
      value: counts.inactive,
      icon: EyeOff,
      to: "/dashboard/properties?status=inactive",
      accentClass: "bg-slate-100 text-secondary",
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Welcome back{user?.fullName ? `, ${user.fullName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Manage your property listings, listing photos, and viewing
            appointments from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/dashboard/properties/new">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
            >
              Add Property
            </Button>
          </Link>
          <Link to="/dashboard/properties">
            <Button
              variant="outline"
              size="md"
              leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}
            >
              Manage Properties
            </Button>
          </Link>
        </div>
      </div>

      {/* Property Status Statistics */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading property statistics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <LoadingSkeleton className="h-4 w-24" />
              <LoadingSkeleton className="mt-3 h-8 w-14" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load property overview"
          message={error}
          onRetry={() => setRetryTick((tick) => tick + 1)}
        />
      ) : (
        <>
          <section aria-label="Property summary statistics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {statCards.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Link
                    key={stat.label}
                    to={stat.to}
                    className="group rounded-xl border border-border bg-surface p-5 shadow-xs transition-all hover:border-accent/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-wide text-secondary uppercase">
                        {stat.label}
                      </span>
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.accentClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold text-primary tabular-nums">
                      {stat.value}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recent Owned Properties */}
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Recent Property Listings</CardTitle>
                <CardDescription>
                  Your most recently created listings across all statuses.
                </CardDescription>
              </div>
              <Link
                to="/dashboard/properties"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                <span>View all properties</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardHeader>

            <CardContent>
              {recentProperties.length === 0 ? (
                <EmptyState
                  icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
                  title="No properties listed yet"
                  description="Create your first property listing to showcase photos and receive viewing requests."
                  action={
                    <Link to="/dashboard/properties/new">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={
                          <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        }
                      >
                        Add Your First Property
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-border">
                  {recentProperties.map((property) => (
                    <div
                      key={property._id}
                      className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/dashboard/properties/${encodeURIComponent(property._id)}/edit`}
                            className="truncate text-sm font-semibold text-primary hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                          >
                            {property.title}
                          </Link>
                          <Badge variant={STATUS_BADGE_VARIANT[property.status]}>
                            {formatPropertyStatusLabel(property.status)}
                          </Badge>
                        </div>
                        <p className="text-xs text-secondary">
                          {formatPropertyTypeLabel(property.propertyType)}{" "}
                          &bull; {formatListingTypeLabel(property.listingType)}{" "}
                          &bull; {formatPropertyLocation(property.location)}{" "}
                          &bull; {formatPropertyPrice(property.price)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Link
                          to={`/dashboard/properties/${encodeURIComponent(property._id)}/edit`}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                          >
                            Edit
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Appointments Navigation Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-start justify-between gap-4 p-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <CalendarCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>My Appointments</span>
              </div>
              <p className="text-xs leading-relaxed text-secondary">
                Review property viewing requests you have submitted for other
                listings.
              </p>
            </div>
            <Link to="/dashboard/appointments" className="shrink-0">
              <Button variant="outline" size="sm">
                Open
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start justify-between gap-4 p-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Incoming Appointments</span>
              </div>
              <p className="text-xs leading-relaxed text-secondary">
                Respond to viewing requests submitted by prospective buyers and
                tenants.
              </p>
            </div>
            <Link to="/dashboard/appointments/incoming" className="shrink-0">
              <Button variant="outline" size="sm">
                Open
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
