import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Building2,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardSkeleton,
  Container,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
} from "../../components/common/index.ts";
import {
  PropertyCard,
  PropertyFilterPanel,
} from "../../components/property/index.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Pagination as PaginationMeta } from "../../types/api.ts";
import type {
  ListingType,
  Property,
  PropertyFilterMetadata,
  PropertyFilters,
  PropertySortOption,
} from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  DEFAULT_SORT_OPTION_METADATA,
  formatListingTypeLabel,
  getSafePropertyApiErrorMessage,
} from "../../utils/propertyFormat.ts";
import {
  buildSearchParamsFromFilters,
  createEmptyFilterDraft,
  DEFAULT_PROPERTY_LIMIT,
  DEFAULT_PROPERTY_PAGE,
  draftToPropertyFilters,
  filtersToDraft,
  getActiveFilterChips,
  MAX_SEARCH_LENGTH,
  parsePropertyFiltersFromSearchParams,
  validatePropertyFilterDraft,
  type ActiveFilterChip,
  type PropertyFilterDraft,
  type PropertyFilterErrors,
} from "../../utils/propertyQueryParams.ts";

const INITIAL_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  totalPages: 0,
  currentPage: DEFAULT_PROPERTY_PAGE,
  pageSize: DEFAULT_PROPERTY_LIMIT,
};

export const PropertiesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const appliedFilters = useMemo(
    () => parsePropertyFiltersFromSearchParams(searchParams),
    [searchParams]
  );

  const [draft, setDraft] = useState<PropertyFilterDraft>(() =>
    filtersToDraft(appliedFilters)
  );
  const [filterErrors, setFilterErrors] = useState<PropertyFilterErrors>({});
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const [metadata, setMetadata] = useState<PropertyFilterMetadata | null>(null);
  const [metadataFailed, setMetadataFailed] = useState(false);

  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const propertiesRequestIdRef = useRef(0);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchInputId = useId();
  const sortSelectId = useId();

  useDocumentTitle("Browse Properties | RealEstate Platform");

  // Keep draft inputs synchronized with URL changes (e.g., Back/Forward navigation or chip removal).
  useEffect(() => {
    setDraft(filtersToDraft(appliedFilters));
    setFilterErrors({});
  }, [appliedFilters]);

  // Fetch filter metadata once on mount without blocking the listings view if it fails.
  useEffect(() => {
    const controller = new AbortController();

    propertyService
      .getPropertyFilters({ signal: controller.signal })
      .then((response) => {
        setMetadata(response.filters);
        setMetadataFailed(false);
      })
      .catch((err: unknown) => {
        if (isRequestCanceled(err)) {
          return;
        }
        setMetadataFailed(true);
      });

    return () => {
      controller.abort();
    };
  }, []);

  // Debounced live keyword search synced to URL query parameters without creating extra history entries.
  useEffect(() => {
    const normalizedDraftSearch = draft.search.trim().replace(/\s+/g, " ");
    const currentSearch = appliedFilters.search ?? "";

    if (normalizedDraftSearch === currentSearch) {
      return;
    }

    if (normalizedDraftSearch.length > MAX_SEARCH_LENGTH) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const nextFilters: PropertyFilters = {
        ...appliedFilters,
        search: normalizedDraftSearch || undefined,
        page: DEFAULT_PROPERTY_PAGE,
      };
      setSearchParams(buildSearchParamsFromFilters(nextFilters), {
        replace: true,
      });
    }, 400);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [draft.search, appliedFilters, setSearchParams]);

  // Fetch properties whenever applied URL filters change.
  useEffect(() => {
    const controller = new AbortController();
    const requestId = propertiesRequestIdRef.current + 1;
    propertiesRequestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    propertyService
      .getProperties(appliedFilters, { signal: controller.signal })
      .then((response) => {
        if (propertiesRequestIdRef.current !== requestId) {
          return;
        }

        const totalPages = response.pagination.totalPages;
        const requestedPage = appliedFilters.page ?? DEFAULT_PROPERTY_PAGE;

        if (totalPages > 0 && requestedPage > totalPages) {
          const correctedFilters: PropertyFilters = {
            ...appliedFilters,
            page: totalPages,
          };
          setSearchParams(buildSearchParamsFromFilters(correctedFilters), {
            replace: true,
          });
          return;
        }

        setProperties(response.properties);
        setPagination(response.pagination);
        setHasLoadedOnce(true);
      })
      .catch((err: unknown) => {
        if (
          propertiesRequestIdRef.current !== requestId ||
          isRequestCanceled(err)
        ) {
          return;
        }
        setError(getSafePropertyApiErrorMessage(err));
      })
      .finally(() => {
        if (propertiesRequestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [appliedFilters, retryTick, setSearchParams]);

  const activeChips = useMemo(
    () => getActiveFilterChips(appliedFilters),
    [appliedFilters]
  );

  const sortOptions =
    metadata && metadata.sortOptions.length > 0
      ? metadata.sortOptions
      : DEFAULT_SORT_OPTION_METADATA;

  const commitFilters = (nextFilters: PropertyFilters, replace = false) => {
    setSearchParams(buildSearchParamsFromFilters(nextFilters), { replace });
  };

  const handleDraftChange = (patch: Partial<PropertyFilterDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setFilterErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch)) {
        if (key in next) {
          delete next[key as keyof PropertyFilterErrors];
        }
      }
      if ("minPrice" in patch || "maxPrice" in patch) {
        delete next.minPrice;
        delete next.maxPrice;
      }
      if ("minArea" in patch || "maxArea" in patch) {
        delete next.minArea;
        delete next.maxArea;
      }
      return next;
    });
  };

  const handleApplyFilters = () => {
    const validationErrors = validatePropertyFilterDraft(draft);
    if (Object.keys(validationErrors).length > 0) {
      setFilterErrors(validationErrors);
      return;
    }

    const nextFilters = draftToPropertyFilters(draft, {
      sort: appliedFilters.sort,
      limit: appliedFilters.limit,
    });
    commitFilters(nextFilters);
    setIsMobileFilterOpen(false);
  };

  const handleSearchBarSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleApplyFilters();
  };

  const handleResetFilters = () => {
    setDraft(createEmptyFilterDraft());
    setFilterErrors({});
    commitFilters({
      sort: appliedFilters.sort ?? "newest",
      page: DEFAULT_PROPERTY_PAGE,
      limit: appliedFilters.limit ?? DEFAULT_PROPERTY_LIMIT,
    });
    setIsMobileFilterOpen(false);
  };

  const handleQuickListingType = (listingType: "" | ListingType) => {
    const nextFilters: PropertyFilters = {
      ...appliedFilters,
      listingType: listingType || undefined,
      page: DEFAULT_PROPERTY_PAGE,
    };
    commitFilters(nextFilters);
  };

  const handleSortChange = (nextSort: PropertySortOption) => {
    const nextFilters: PropertyFilters = {
      ...appliedFilters,
      sort: nextSort,
      page: DEFAULT_PROPERTY_PAGE,
    };
    commitFilters(nextFilters);
  };

  const handlePageChange = (nextPage: number) => {
    if (
      nextPage < 1 ||
      (pagination.totalPages > 0 && nextPage > pagination.totalPages)
    ) {
      return;
    }
    const nextFilters: PropertyFilters = {
      ...appliedFilters,
      page: nextPage,
    };
    commitFilters(nextFilters);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleRemoveChip = (chip: ActiveFilterChip) => {
    const nextFilters: PropertyFilters = {
      ...appliedFilters,
      page: DEFAULT_PROPERTY_PAGE,
    };

    if (chip.key === "amenities" && chip.value) {
      const remaining = (appliedFilters.amenities ?? []).filter(
        (item) => item !== chip.value
      );
      nextFilters.amenities = remaining.length > 0 ? remaining : undefined;
    } else {
      delete nextFilters[chip.key];
    }

    commitFilters(nextFilters);
  };

  const startIndex =
    pagination.totalRecords === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.pageSize + 1;
  const endIndex = Math.min(
    pagination.currentPage * pagination.pageSize,
    pagination.totalRecords
  );

  const resultsSummaryText = isLoading && !hasLoadedOnce
    ? "Loading available properties..."
    : pagination.totalRecords === 0
      ? "0 matching properties"
      : `Showing ${startIndex}–${endIndex} of ${pagination.totalRecords} available ${pagination.totalRecords === 1 ? "property" : "properties"}`;

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Page Header & Search Bar */}
      <section className="border-b border-border bg-surface py-8">
        <Container>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                  Browse Properties
                </h1>
                <p className="mt-1 text-sm text-secondary">
                  Search available residential, land, and commercial listings.
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter by listing type"
                className="inline-flex self-start rounded-lg border border-border bg-background p-1 sm:self-auto"
              >
                <button
                  type="button"
                  onClick={() => handleQuickListingType("")}
                  aria-pressed={!appliedFilters.listingType}
                  className={cn(
                    "rounded-md px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    !appliedFilters.listingType
                      ? "bg-primary text-white shadow-2xs"
                      : "text-secondary hover:text-primary"
                  )}
                >
                  All
                </button>
                {(["sale", "rent"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleQuickListingType(type)}
                    aria-pressed={appliedFilters.listingType === type}
                    className={cn(
                      "rounded-md px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      appliedFilters.listingType === type
                        ? "bg-primary text-white shadow-2xs"
                        : "text-secondary hover:text-primary"
                    )}
                  >
                    {formatListingTypeLabel(type)}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSearchBarSubmit}
              noValidate
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <label htmlFor={searchInputId} className="sr-only">
                  Search properties by title, description, or location
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-secondary"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id={searchInputId}
                  type="text"
                  inputMode="search"
                  maxLength={MAX_SEARCH_LENGTH}
                  value={draft.search}
                  onChange={(event) =>
                    handleDraftChange({ search: event.target.value })
                  }
                  placeholder="Search by keyword, neighborhood, city, or ZIP..."
                  className={cn(
                    "block h-11 w-full rounded-lg border border-border bg-surface pl-10 text-sm text-primary placeholder:text-secondary transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20",
                    draft.search ? "pr-10" : "pr-4"
                  )}
                />
                {draft.search && (
                  <button
                    type="button"
                    onClick={() => {
                      handleDraftChange({ search: "" });
                      commitFilters(
                        {
                          ...appliedFilters,
                          search: undefined,
                          page: DEFAULT_PROPERTY_PAGE,
                        },
                        true
                      );
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-secondary transition-colors hover:bg-slate-100 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="h-11 flex-1 sm:flex-initial"
                >
                  Search
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  aria-expanded={isMobileFilterOpen}
                  onClick={() => setIsMobileFilterOpen(true)}
                  leftIcon={
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  }
                  className="h-11 flex-1 sm:flex-initial lg:hidden"
                >
                  <span>Filters</span>
                  {activeChips.length > 0 && (
                    <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white">
                      {activeChips.length}
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </Container>
      </section>

      <Container className="mt-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          {/* Desktop Sidebar */}
          <aside
            aria-label="Property filters"
            className="hidden w-80 shrink-0 lg:sticky lg:top-24 lg:block"
          >
            <Card className="lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                  <h2 className="text-base font-semibold text-primary">
                    Filters
                  </h2>
                  {activeChips.length > 0 && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-accent">
                      {activeChips.length} active
                    </span>
                  )}
                </div>

                <PropertyFilterPanel
                  draft={draft}
                  errors={filterErrors}
                  metadata={metadata}
                  onDraftChange={handleDraftChange}
                  onApply={handleApplyFilters}
                  onReset={handleResetFilters}
                  hasActiveFilters={activeChips.length > 0}
                />
              </CardContent>
            </Card>
          </aside>

          {/* Main Results Area */}
          <div ref={resultsTopRef} className="min-w-0 flex-1 space-y-5">
            <h2 className="sr-only">Property results</h2>
            {metadataFailed && (
              <Alert variant="warning">
                Filter suggestions are temporarily unavailable. You can still
                search and filter using all standard property criteria.
              </Alert>
            )}

            {/* Results Toolbar */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center">
              <p
                aria-live="polite"
                className="text-sm font-medium text-primary"
              >
                {resultsSummaryText}
                {isLoading && hasLoadedOnce && (
                  <span className="ml-2 text-xs font-normal text-secondary">
                    (Updating...)
                  </span>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor={sortSelectId}
                  className="shrink-0 text-xs font-semibold text-secondary uppercase"
                >
                  Sort by
                </label>
                <select
                  id={sortSelectId}
                  value={appliedFilters.sort ?? "newest"}
                  onChange={(event) =>
                    handleSortChange(event.target.value as PropertySortOption)
                  }
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:w-auto"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div
                aria-label="Active filters"
                className="flex flex-wrap items-center gap-2"
              >
                {activeChips.map((chip) => (
                  <button
                    key={`${chip.key}-${chip.value ?? chip.label}`}
                    type="button"
                    onClick={() => handleRemoveChip(chip)}
                    aria-label={`Remove filter: ${chip.label}`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-left text-xs font-medium text-primary transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="break-words">{chip.label}</span>
                    <X className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Clear all filters</span>
                </button>
              </div>
            )}

            {/* Results Content */}
            {isLoading ? (
              <div
                aria-busy="true"
                aria-label="Loading properties"
                className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : error ? (
              <ErrorState
                title="Unable to load properties"
                message={error}
                onRetry={() => setRetryTick((tick) => tick + 1)}
              />
            ) : properties.length === 0 ? (
              activeChips.length > 0 ? (
                <EmptyState
                  icon={<Search className="h-6 w-6" aria-hidden="true" />}
                  title="No properties match your filters"
                  description="Try adjusting your price range, location, or property criteria to see more available listings."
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
                      Reset all filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
                  title="No properties available yet"
                  description="There are currently no available listings published in the marketplace."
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
              )
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {properties.map((property) => (
                    <PropertyCard key={property._id} property={property} />
                  ))}
                </div>

                <Pagination
                  currentPage={pagination.currentPage}
                  totalPages={pagination.totalPages}
                  onPageChange={handlePageChange}
                  className="pt-4"
                />
              </>
            )}
          </div>
        </div>
      </Container>

      {/* Mobile Filter Modal */}
      <Modal
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        title="Filter Properties"
        description="Refine available listings by type, location, price, area, and amenities."
        size="lg"
      >
        <PropertyFilterPanel
          draft={draft}
          errors={filterErrors}
          metadata={metadata}
          onDraftChange={handleDraftChange}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
          hasActiveFilters={activeChips.length > 0}
        />
      </Modal>
    </div>
  );
};
