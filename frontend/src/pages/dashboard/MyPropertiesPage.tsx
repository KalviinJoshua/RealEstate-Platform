import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Building2, PlusCircle, RotateCcw, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  Select,
} from "../../components/common/index.ts";
import { OwnerPropertyCard } from "../../components/property/index.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Pagination as PaginationMeta } from "../../types/api.ts";
import {
  LISTING_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type ListingType,
  type OwnerPropertyFilters,
  type Property,
  type PropertySortOption,
  type PropertyStatus,
  type PropertyType,
} from "../../types/property.ts";
import {
  DEFAULT_SORT_OPTION_METADATA,
  formatListingTypeLabel,
  formatPropertyStatusLabel,
  formatPropertyTypeLabel,
  getSafePropertyApiErrorMessage,
} from "../../utils/propertyFormat.ts";
import {
  buildSearchParamsFromOwnerFilters,
  DEFAULT_PROPERTY_LIMIT,
  DEFAULT_PROPERTY_PAGE,
  MAX_SEARCH_LENGTH,
  parseOwnerPropertyFiltersFromSearchParams,
} from "../../utils/propertyQueryParams.ts";
import { parsePropertyMutationError } from "../../utils/propertyValidation.ts";

const INITIAL_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  totalPages: 0,
  currentPage: DEFAULT_PROPERTY_PAGE,
  pageSize: DEFAULT_PROPERTY_LIMIT,
};

export const MyPropertiesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const appliedFilters = useMemo(
    () => parseOwnerPropertyFiltersFromSearchParams(searchParams),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(appliedFilters.search ?? "");
  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [pendingDeactivate, setPendingDeactivate] = useState<Property | null>(
    null
  );
  const [isMutating, setIsMutating] = useState(false);
  const [mutationMessage, setMutationMessage] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  const mutatingRef = useRef(false);
  const requestIdRef = useRef(0);
  const searchInputId = useId();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "My Properties | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    setSearchInput(appliedFilters.search ?? "");
  }, [appliedFilters.search]);

  useEffect(() => {
    const normalized = searchInput.trim().replace(/\s+/g, " ");
    const current = appliedFilters.search ?? "";
    if (normalized === current || normalized.length > MAX_SEARCH_LENGTH) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const nextFilters: OwnerPropertyFilters = {
        ...appliedFilters,
        search: normalized || undefined,
        page: DEFAULT_PROPERTY_PAGE,
      };
      setSearchParams(buildSearchParamsFromOwnerFilters(nextFilters), {
        replace: true,
      });
    }, 400);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [searchInput, appliedFilters, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    propertyService
      .getMyProperties(appliedFilters, { signal: controller.signal })
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }

        const totalPages = response.pagination.totalPages;
        const requestedPage = appliedFilters.page ?? DEFAULT_PROPERTY_PAGE;

        if (totalPages > 0 && requestedPage > totalPages) {
          setSearchParams(
            buildSearchParamsFromOwnerFilters({
              ...appliedFilters,
              page: totalPages,
            }),
            { replace: true }
          );
          return;
        }

        setProperties(response.properties);
        setPagination(response.pagination);
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== requestId || isRequestCanceled(err)) {
          return;
        }
        setError(
          getSafePropertyApiErrorMessage(
            err,
            "Unable to load your property listings right now."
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
  }, [appliedFilters, retryTick, setSearchParams]);

  const updateFilter = (patch: Partial<OwnerPropertyFilters>) => {
    const nextFilters: OwnerPropertyFilters = {
      ...appliedFilters,
      ...patch,
      page: DEFAULT_PROPERTY_PAGE,
    };
    setSearchParams(buildSearchParamsFromOwnerFilters(nextFilters));
  };

  const hasActiveFilters = Boolean(
    appliedFilters.search ||
      appliedFilters.propertyType ||
      appliedFilters.listingType ||
      appliedFilters.status
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setSearchParams(
      buildSearchParamsFromOwnerFilters({
        sort: appliedFilters.sort ?? "newest",
        page: DEFAULT_PROPERTY_PAGE,
        limit: appliedFilters.limit ?? DEFAULT_PROPERTY_LIMIT,
      })
    );
  };

  const handleConfirmDeactivate = async () => {
    if (!pendingDeactivate || mutatingRef.current || isMutating) {
      return;
    }

    const targetId = pendingDeactivate._id;
    mutatingRef.current = true;
    setIsMutating(true);
    setMutationMessage(null);

    try {
      const response = await propertyService.deleteProperty(targetId);
      setPendingDeactivate(null);
      setMutationMessage({
        variant: "success",
        text: `"${response.property.title}" has been deactivated and removed from public search.`,
      });
      setRetryTick((tick) => tick + 1);
    } catch (err) {
      const parsed = parsePropertyMutationError(err, {
        fallback: "Unable to deactivate this property.",
        timeoutMessage:
          "Deactivation timed out. Refreshing your listings to check the current status.",
      });
      setPendingDeactivate(null);
      setMutationMessage({
        variant: "error",
        text: parsed.message,
      });
      if (parsed.isTimeout || parsed.isNotFound) {
        setRetryTick((tick) => tick + 1);
      }
    } finally {
      mutatingRef.current = false;
      setIsMutating(false);
    }
  };

  const handleReactivate = async (property: Property) => {
    if (mutatingRef.current || isMutating) {
      return;
    }

    mutatingRef.current = true;
    setIsMutating(true);
    setMutationMessage(null);

    try {
      const response = await propertyService.updateProperty(property._id, {
        status: "available",
      });
      setMutationMessage({
        variant: "success",
        text: `"${response.property.title}" is now marked Available.`,
      });
      setRetryTick((tick) => tick + 1);
    } catch (err) {
      const parsed = parsePropertyMutationError(err, {
        fallback: "Unable to reactivate this property.",
      });
      setMutationMessage({
        variant: "error",
        text: parsed.message,
      });
    } finally {
      mutatingRef.current = false;
      setIsMutating(false);
    }
  };

  const propertyTypeOptions = [
    { value: "", label: "All property types" },
    ...PROPERTY_TYPES.map((type) => ({
      value: type,
      label: formatPropertyTypeLabel(type),
    })),
  ];

  const listingTypeOptions = [
    { value: "", label: "All listing types" },
    ...LISTING_TYPES.map((type) => ({
      value: type,
      label: formatListingTypeLabel(type),
    })),
  ];

  const statusOptions = [
    { value: "", label: "All statuses" },
    ...PROPERTY_STATUSES.map((status) => ({
      value: status,
      label: formatPropertyStatusLabel(status),
    })),
  ];

  const sortOptions = DEFAULT_SORT_OPTION_METADATA.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            My Properties
          </h1>
          <p className="mt-1 text-sm text-secondary">
            {isLoading
              ? "Loading your property listings..."
              : `${pagination.totalRecords} ${pagination.totalRecords === 1 ? "property" : "properties"} found`}
          </p>
        </div>

        <Link to="/dashboard/properties/new">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
          >
            Add Property
          </Button>
        </Link>
      </div>

      {mutationMessage && (
        <Alert
          variant={mutationMessage.variant}
          onDismiss={() => setMutationMessage(null)}
        >
          {mutationMessage.text}
        </Alert>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <label htmlFor={searchInputId} className="sr-only">
                Search your properties
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-secondary"
                aria-hidden="true"
              />
              <input
                id={searchInputId}
                type="search"
                maxLength={MAX_SEARCH_LENGTH}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search title, city, or address..."
                className="block h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-primary placeholder:text-secondary transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Filter by status"
                value={appliedFilters.status ?? ""}
                onChange={(event) =>
                  updateFilter({
                    status: (event.target.value as PropertyStatus) || undefined,
                  })
                }
                options={statusOptions}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Filter by property type"
                value={appliedFilters.propertyType ?? ""}
                onChange={(event) =>
                  updateFilter({
                    propertyType:
                      (event.target.value as PropertyType) || undefined,
                  })
                }
                options={propertyTypeOptions}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Filter by listing type"
                value={appliedFilters.listingType ?? ""}
                onChange={(event) =>
                  updateFilter({
                    listingType:
                      (event.target.value as ListingType) || undefined,
                  })
                }
                options={listingTypeOptions}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Sort properties"
                value={appliedFilters.sort ?? "newest"}
                onChange={(event) =>
                  updateFilter({
                    sort: event.target.value as PropertySortOption,
                  })
                }
                options={sortOptions}
              />
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end border-t border-border pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Listings */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading your properties"
          className="space-y-4"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load your properties"
          message={error}
          onRetry={() => setRetryTick((tick) => tick + 1)}
        />
      ) : properties.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden="true" />}
            title="No matching properties"
            description="Try clearing or adjusting your search filters."
            action={
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                }
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
            title="No properties listed yet"
            description="Publish your first listing to make it discoverable on the marketplace."
            action={
              <Link to="/dashboard/properties/new">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  Add Property
                </Button>
              </Link>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          {properties.map((property) => (
            <OwnerPropertyCard
              key={property._id}
              property={property}
              onRequestDeactivate={setPendingDeactivate}
              onReactivate={handleReactivate}
              isMutating={isMutating}
            />
          ))}

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) =>
              setSearchParams(
                buildSearchParamsFromOwnerFilters({
                  ...appliedFilters,
                  page: nextPage,
                })
              )
            }
            className="pt-2"
          />
        </div>
      )}

      {/* Soft Deactivation Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingDeactivate)}
        onClose={() => {
          if (!isMutating) setPendingDeactivate(null);
        }}
        title="Deactivate Property"
        description={pendingDeactivate?.title}
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={() => setPendingDeactivate(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isMutating}
              onClick={() => void handleConfirmDeactivate()}
            >
              {isMutating ? "Deactivating..." : "Deactivate Property"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-secondary">
          Deactivating this listing sets its status to{" "}
          <strong className="text-primary">Inactive</strong> and removes it from
          public property searches. Your property record, uploaded photos, and
          existing appointment records are preserved, and you can reactivate it
          later from My Properties or Edit Property.
        </p>
      </Modal>
    </div>
  );
};
