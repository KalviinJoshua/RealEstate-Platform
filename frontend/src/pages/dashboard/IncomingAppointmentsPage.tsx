import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  CalendarClock,
  Home,
  PlusCircle,
  RotateCcw,
  Search,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AppointmentCard,
  AppointmentDetailsModal,
  AppointmentFilterPanel,
  CancelAppointmentModal,
  CompleteAppointmentModal,
  ConfirmAppointmentModal,
  RescheduleAppointmentModal,
} from "../../components/appointment/index.ts";
import {
  Alert,
  Button,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  type SelectOption,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { appointmentService } from "../../services/appointmentService.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Pagination as PaginationMeta } from "../../types/api.ts";
import type {
  Appointment,
  AppointmentStatus,
  IncomingAppointmentsFilters,
} from "../../types/appointment.ts";
import type { Property } from "../../types/property.ts";
import {
  buildSearchParamsFromIncomingAppointmentFilters,
  DEFAULT_APPOINTMENT_LIMIT,
  DEFAULT_APPOINTMENT_PAGE,
  parseIncomingAppointmentsFiltersFromSearchParams,
  toApiIncomingAppointmentsFilters,
  validateAppointmentDateRange,
} from "../../utils/appointmentQueryParams.ts";
import { getSafeAppointmentApiErrorMessage } from "../../utils/appointmentValidation.ts";
import {
  formatPropertyStatusLabel,
  getSafePropertyApiErrorMessage,
  isValidMongoObjectId,
} from "../../utils/propertyFormat.ts";
import { MAX_PROPERTY_LIMIT } from "../../utils/propertyQueryParams.ts";

const INITIAL_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  totalPages: 0,
  currentPage: DEFAULT_APPOINTMENT_PAGE,
  pageSize: DEFAULT_APPOINTMENT_LIMIT,
};

export const IncomingAppointmentsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const appliedFilters = useMemo(
    () => parseIncomingAppointmentsFiltersFromSearchParams(searchParams),
    [searchParams]
  );

  const [fromDateInput, setFromDateInput] = useState(
    appliedFilters.fromDate ?? ""
  );
  const [toDateInput, setToDateInput] = useState(appliedFilters.toDate ?? "");
  const [dateRangeError, setDateRangeError] = useState<string | undefined>(
    undefined
  );

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  // Owned property filter state
  const [ownedProperties, setOwnedProperties] = useState<Property[]>([]);
  const [selectedUrlProperty, setSelectedUrlProperty] =
    useState<Property | null>(null);
  const [totalOwnedProperties, setTotalOwnedProperties] = useState<
    number | null
  >(null);
  const [propertyFilterPage, setPropertyFilterPage] = useState(1);
  const [propertyFilterTotalPages, setPropertyFilterTotalPages] = useState(0);
  const [propertySearchInput, setPropertySearchInput] = useState("");
  const [debouncedPropertySearch, setDebouncedPropertySearch] = useState("");
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [isLoadingMoreProperties, setIsLoadingMoreProperties] = useState(false);
  const [propertyFilterError, setPropertyFilterError] = useState<
    string | undefined
  >(undefined);

  // Modals & action feedback
  const [detailsAppointmentId, setDetailsAppointmentId] = useState<
    string | null
  >(null);
  const [detailRefreshTrigger, setDetailRefreshTrigger] = useState(0);
  const [pendingConfirm, setPendingConfirm] = useState<Appointment | null>(
    null
  );
  const [pendingComplete, setPendingComplete] = useState<Appointment | null>(
    null
  );
  const [pendingReschedule, setPendingReschedule] =
    useState<Appointment | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Appointment | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  const requestIdRef = useRef(0);
  const propertyRequestIdRef = useRef(0);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Incoming Appointments | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    setFromDateInput(appliedFilters.fromDate ?? "");
    setToDateInput(appliedFilters.toDate ?? "");
    setDateRangeError(undefined);
  }, [appliedFilters.fromDate, appliedFilters.toDate]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebouncedPropertySearch(propertySearchInput.trim());
    }, 350);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [propertySearchInput]);

  // Fetch initial/filtered owned properties for the Property dropdown (up to MAX_PROPERTY_LIMIT per page).
  useEffect(() => {
    const controller = new AbortController();
    const requestId = propertyRequestIdRef.current + 1;
    propertyRequestIdRef.current = requestId;

    setIsLoadingProperties(true);
    setPropertyFilterError(undefined);

    propertyService
      .getMyProperties(
        {
          page: 1,
          limit: MAX_PROPERTY_LIMIT,
          sort: "newest",
          ...(debouncedPropertySearch
            ? { search: debouncedPropertySearch }
            : {}),
        },
        { signal: controller.signal }
      )
      .then((response) => {
        if (propertyRequestIdRef.current !== requestId) {
          return;
        }
        setOwnedProperties(response.properties);
        setPropertyFilterPage(response.pagination.currentPage);
        setPropertyFilterTotalPages(response.pagination.totalPages);
        if (!debouncedPropertySearch) {
          setTotalOwnedProperties(response.pagination.totalRecords);
        }
      })
      .catch((err: unknown) => {
        if (
          propertyRequestIdRef.current !== requestId ||
          isRequestCanceled(err)
        ) {
          return;
        }
        setPropertyFilterError(
          getSafePropertyApiErrorMessage(
            err,
            "Unable to load your property filter options."
          )
        );
      })
      .finally(() => {
        if (propertyRequestIdRef.current === requestId) {
          setIsLoadingProperties(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [debouncedPropertySearch]);

  // If a valid propertyId from the URL is not on the loaded page, fetch its owner record directly.
  useEffect(() => {
    const targetId = appliedFilters.propertyId;
    if (!targetId || !isValidMongoObjectId(targetId)) {
      setSelectedUrlProperty(null);
      return;
    }

    if (ownedProperties.some((item) => item._id === targetId)) {
      setSelectedUrlProperty(null);
      return;
    }

    const controller = new AbortController();
    propertyService
      .getMyPropertyById(targetId, { signal: controller.signal })
      .then((response) => {
        setSelectedUrlProperty(response.property);
      })
      .catch(() => {
        setSelectedUrlProperty(null);
      });

    return () => {
      controller.abort();
    };
  }, [appliedFilters.propertyId, ownedProperties]);

  const handleLoadMoreProperties = async () => {
    if (
      isLoadingMoreProperties ||
      propertyFilterPage >= propertyFilterTotalPages
    ) {
      return;
    }

    const nextPage = propertyFilterPage + 1;
    setIsLoadingMoreProperties(true);
    setPropertyFilterError(undefined);

    try {
      const response = await propertyService.getMyProperties({
        page: nextPage,
        limit: MAX_PROPERTY_LIMIT,
        sort: "newest",
        ...(debouncedPropertySearch
          ? { search: debouncedPropertySearch }
          : {}),
      });
      setOwnedProperties((prev) => {
        const existingIds = new Set(prev.map((item) => item._id));
        const additions = response.properties.filter(
          (item) => !existingIds.has(item._id)
        );
        return [...prev, ...additions];
      });
      setPropertyFilterPage(response.pagination.currentPage);
      setPropertyFilterTotalPages(response.pagination.totalPages);
    } catch (err: unknown) {
      setPropertyFilterError(
        getSafePropertyApiErrorMessage(
          err,
          "Unable to load additional owned properties."
        )
      );
    } finally {
      setIsLoadingMoreProperties(false);
    }
  };

  // Fetch incoming appointments
  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    const apiFilters = toApiIncomingAppointmentsFilters(appliedFilters);

    appointmentService
      .getIncomingAppointments(apiFilters, { signal: controller.signal })
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }

        const totalPages = response.pagination.totalPages;
        const requestedPage = appliedFilters.page ?? DEFAULT_APPOINTMENT_PAGE;

        if (totalPages > 0 && requestedPage > totalPages) {
          setSearchParams(
            buildSearchParamsFromIncomingAppointmentFilters({
              ...appliedFilters,
              page: totalPages,
            }),
            { replace: true }
          );
          return;
        }

        if (totalPages === 0 && requestedPage > 1) {
          setSearchParams(
            buildSearchParamsFromIncomingAppointmentFilters({
              ...appliedFilters,
              page: DEFAULT_APPOINTMENT_PAGE,
            }),
            { replace: true }
          );
          return;
        }

        setAppointments(response.appointments);
        setPagination(response.pagination);
        setHasLoadedOnce(true);
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== requestId || isRequestCanceled(err)) {
          return;
        }
        setError(
          getSafeAppointmentApiErrorMessage(
            err,
            "Unable to load incoming appointments right now."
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

  const updateFilters = useCallback(
    (patch: Partial<IncomingAppointmentsFilters>) => {
      const nextFilters: IncomingAppointmentsFilters = {
        ...appliedFilters,
        ...patch,
        page: DEFAULT_APPOINTMENT_PAGE,
      };
      setSearchParams(
        buildSearchParamsFromIncomingAppointmentFilters(nextFilters)
      );
    },
    [appliedFilters, setSearchParams]
  );

  const handleDateChange = (nextFrom: string, nextTo: string) => {
    setFromDateInput(nextFrom);
    setToDateInput(nextTo);

    const rangeValidationError = validateAppointmentDateRange(nextFrom, nextTo);
    if (rangeValidationError) {
      setDateRangeError(rangeValidationError);
      return;
    }

    setDateRangeError(undefined);
    updateFilters({
      fromDate: nextFrom.trim() || undefined,
      toDate: nextTo.trim() || undefined,
    });
  };

  const handleResetFilters = () => {
    setFromDateInput("");
    setToDateInput("");
    setPropertySearchInput("");
    setDateRangeError(undefined);
    setSearchParams(
      buildSearchParamsFromIncomingAppointmentFilters({
        page: DEFAULT_APPOINTMENT_PAGE,
        limit: appliedFilters.limit ?? DEFAULT_APPOINTMENT_LIMIT,
      })
    );
  };

  const propertyOptions: SelectOption[] = useMemo(() => {
    const merged = [...ownedProperties];
    if (
      selectedUrlProperty &&
      !merged.some((item) => item._id === selectedUrlProperty._id)
    ) {
      merged.unshift(selectedUrlProperty);
    }

    const baseLabel =
      merged.length === 0 && !isLoadingProperties
        ? "No owned properties"
        : "All owned properties";

    return [
      { value: "", label: baseLabel },
      ...merged.map((property) => ({
        value: property._id,
        label:
          property.status === "available"
            ? property.title
            : `${property.title} (${formatPropertyStatusLabel(property.status)})`,
      })),
    ];
  }, [ownedProperties, selectedUrlProperty, isLoadingProperties]);

  const hasActiveFilters = Boolean(
    appliedFilters.status ||
      appliedFilters.propertyId ||
      appliedFilters.fromDate ||
      appliedFilters.toDate ||
      fromDateInput ||
      toDateInput
  );

  const handleMutationSuccess = (
    updatedAppointment: Appointment,
    message: string
  ) => {
    setPendingConfirm(null);
    setPendingComplete(null);
    setPendingReschedule(null);
    setPendingCancel(null);
    setStatusMessage({ variant: "success", text: message });
    setRetryTick((tick) => tick + 1);
    if (detailsAppointmentId === updatedAppointment._id) {
      setDetailRefreshTrigger((tick) => tick + 1);
    }
  };

  const handleRefreshNeeded = (appointmentId: string) => {
    setRetryTick((tick) => tick + 1);
    if (detailsAppointmentId === appointmentId) {
      setDetailRefreshTrigger((tick) => tick + 1);
    }
  };

  const mutatingAppointmentId =
    pendingConfirm?._id ??
    pendingComplete?._id ??
    pendingReschedule?._id ??
    pendingCancel?._id ??
    null;

  const hasNoOwnedProperties =
    totalOwnedProperties === 0 &&
    !isLoadingProperties &&
    !propertyFilterError &&
    !hasActiveFilters;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Incoming Appointments
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Review and manage viewing requests submitted for properties you own.
          </p>
          <p className="mt-1 text-xs font-medium text-secondary">
            {isLoading
              ? "Loading incoming appointments..."
              : `${pagination.totalRecords} incoming ${pagination.totalRecords === 1 ? "appointment" : "appointments"} total`}
          </p>
        </div>

        <Link to="/dashboard/properties" className="shrink-0">
          <Button
            variant="outline"
            size="md"
            leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}
          >
            My Properties
          </Button>
        </Link>
      </div>

      {statusMessage && (
        <Alert
          variant={statusMessage.variant}
          onDismiss={() => setStatusMessage(null)}
        >
          {statusMessage.text}
        </Alert>
      )}

      {/* Filter Panel */}
      <AppointmentFilterPanel
        status={appliedFilters.status ?? ""}
        fromDate={fromDateInput}
        toDate={toDateInput}
        dateRangeError={dateRangeError}
        hasActiveFilters={hasActiveFilters}
        onStatusChange={(nextStatus: AppointmentStatus | "") =>
          updateFilters({ status: nextStatus || undefined })
        }
        onFromDateChange={(nextFrom) => handleDateChange(nextFrom, toDateInput)}
        onToDateChange={(nextTo) => handleDateChange(fromDateInput, nextTo)}
        onResetFilters={handleResetFilters}
        showPropertyFilter
        propertyId={appliedFilters.propertyId ?? ""}
        propertyOptions={propertyOptions}
        isLoadingProperties={isLoadingProperties}
        propertyFilterError={propertyFilterError}
        propertySearchQuery={propertySearchInput}
        onPropertySearchQueryChange={setPropertySearchInput}
        onPropertyChange={(nextPropertyId) =>
          updateFilters({
            propertyId: isValidMongoObjectId(nextPropertyId)
              ? nextPropertyId
              : undefined,
          })
        }
        hasMoreProperties={propertyFilterPage < propertyFilterTotalPages}
        totalOwnedProperties={totalOwnedProperties ?? undefined}
        onLoadMoreProperties={() => void handleLoadMoreProperties()}
        isLoadingMoreProperties={isLoadingMoreProperties}
      />

      {/* Content States */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label={
            hasLoadedOnce
              ? "Updating incoming appointments"
              : "Loading incoming appointments"
          }
          className="space-y-4"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load incoming appointments"
          message={error}
          onRetry={() => setRetryTick((tick) => tick + 1)}
        />
      ) : appointments.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden="true" />}
            title="No incoming appointments match these filters"
            description="Adjust your status, property, or date filters to view other incoming requests."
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
        ) : hasNoOwnedProperties ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
            title="You do not own any property listings yet"
            description="Create a property listing first so prospective buyers or tenants can request viewings."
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
        ) : (
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" aria-hidden="true" />}
            title="No incoming appointments yet"
            description="When prospective buyers or tenants request a viewing for your properties, their requests will appear here."
          />
        )
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              context="incoming"
              currentUserId={user?.id}
              onViewDetails={(item) => setDetailsAppointmentId(item._id)}
              onConfirm={setPendingConfirm}
              onComplete={setPendingComplete}
              onReschedule={setPendingReschedule}
              onCancel={setPendingCancel}
              isMutatingThisAppointment={
                mutatingAppointmentId === appointment._id
              }
            />
          ))}

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) =>
              setSearchParams(
                buildSearchParamsFromIncomingAppointmentFilters({
                  ...appliedFilters,
                  page: nextPage,
                })
              )
            }
            className="pt-2"
          />
        </div>
      )}

      {/* Details & Action Modals */}
      <AppointmentDetailsModal
        appointmentId={detailsAppointmentId}
        context="incoming"
        currentUserId={user?.id}
        onClose={() => setDetailsAppointmentId(null)}
        onConfirm={setPendingConfirm}
        onComplete={setPendingComplete}
        onReschedule={setPendingReschedule}
        onCancel={setPendingCancel}
        mutatingAppointmentId={mutatingAppointmentId}
        refreshTrigger={detailRefreshTrigger}
      />

      <ConfirmAppointmentModal
        appointment={pendingConfirm}
        onClose={() => setPendingConfirm(null)}
        onSuccess={handleMutationSuccess}
        onRefreshNeeded={handleRefreshNeeded}
      />

      <CompleteAppointmentModal
        appointment={pendingComplete}
        onClose={() => setPendingComplete(null)}
        onSuccess={handleMutationSuccess}
        onRefreshNeeded={handleRefreshNeeded}
      />

      <RescheduleAppointmentModal
        appointment={pendingReschedule}
        onClose={() => setPendingReschedule(null)}
        onSuccess={handleMutationSuccess}
        onRefreshNeeded={handleRefreshNeeded}
      />

      <CancelAppointmentModal
        appointment={pendingCancel}
        onClose={() => setPendingCancel(null)}
        onSuccess={handleMutationSuccess}
        onRefreshNeeded={handleRefreshNeeded}
      />
    </div>
  );
};
