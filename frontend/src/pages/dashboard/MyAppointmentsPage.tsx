import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, Compass, RotateCcw, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AppointmentCard,
  AppointmentDetailsModal,
  AppointmentFilterPanel,
  CancelAppointmentModal,
  RescheduleAppointmentModal,
} from "../../components/appointment/index.ts";
import {
  Alert,
  Button,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { isRequestCanceled } from "../../services/api.ts";
import { appointmentService } from "../../services/appointmentService.ts";
import type { Pagination as PaginationMeta } from "../../types/api.ts";
import type {
  Appointment,
  AppointmentStatus,
  MyAppointmentsFilters,
} from "../../types/appointment.ts";
import {
  buildSearchParamsFromMyAppointmentFilters,
  DEFAULT_APPOINTMENT_LIMIT,
  DEFAULT_APPOINTMENT_PAGE,
  parseMyAppointmentsFiltersFromSearchParams,
  toApiMyAppointmentsFilters,
  validateAppointmentDateRange,
} from "../../utils/appointmentQueryParams.ts";
import { getSafeAppointmentApiErrorMessage } from "../../utils/appointmentValidation.ts";

const INITIAL_PAGINATION: PaginationMeta = {
  totalRecords: 0,
  totalPages: 0,
  currentPage: DEFAULT_APPOINTMENT_PAGE,
  pageSize: DEFAULT_APPOINTMENT_LIMIT,
};

export const MyAppointmentsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const appliedFilters = useMemo(
    () => parseMyAppointmentsFiltersFromSearchParams(searchParams),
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

  const [detailsAppointmentId, setDetailsAppointmentId] = useState<
    string | null
  >(null);
  const [detailRefreshTrigger, setDetailRefreshTrigger] = useState(0);
  const [pendingReschedule, setPendingReschedule] =
    useState<Appointment | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Appointment | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "My Appointments | RealEstate Platform";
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
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    const apiFilters = toApiMyAppointmentsFilters(appliedFilters);

    appointmentService
      .getMyAppointments(apiFilters, { signal: controller.signal })
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }

        const totalPages = response.pagination.totalPages;
        const requestedPage = appliedFilters.page ?? DEFAULT_APPOINTMENT_PAGE;

        if (totalPages > 0 && requestedPage > totalPages) {
          setSearchParams(
            buildSearchParamsFromMyAppointmentFilters({
              ...appliedFilters,
              page: totalPages,
            }),
            { replace: true }
          );
          return;
        }

        if (totalPages === 0 && requestedPage > 1) {
          setSearchParams(
            buildSearchParamsFromMyAppointmentFilters({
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
            "Unable to load your requested appointments right now."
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
    (patch: Partial<MyAppointmentsFilters>) => {
      const nextFilters: MyAppointmentsFilters = {
        ...appliedFilters,
        ...patch,
        page: DEFAULT_APPOINTMENT_PAGE,
      };
      setSearchParams(buildSearchParamsFromMyAppointmentFilters(nextFilters));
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
    setDateRangeError(undefined);
    setSearchParams(
      buildSearchParamsFromMyAppointmentFilters({
        page: DEFAULT_APPOINTMENT_PAGE,
        limit: appliedFilters.limit ?? DEFAULT_APPOINTMENT_LIMIT,
      })
    );
  };

  const hasActiveFilters = Boolean(
    appliedFilters.status ||
      appliedFilters.fromDate ||
      appliedFilters.toDate ||
      fromDateInput ||
      toDateInput
  );

  const handleMutationSuccess = (
    updatedAppointment: Appointment,
    message: string
  ) => {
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
    pendingReschedule?._id ?? pendingCancel?._id ?? null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            My Appointments
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Track, reschedule, or cancel property viewing requests you have
            submitted.
          </p>
          <p className="mt-1 text-xs font-medium text-secondary">
            {isLoading
              ? "Loading your appointments..."
              : `${pagination.totalRecords} ${pagination.totalRecords === 1 ? "appointment" : "appointments"} total`}
          </p>
        </div>

        <Link to="/properties" className="shrink-0">
          <Button
            variant="outline"
            size="md"
            leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
          >
            Browse Properties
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
      />

      {/* Content States */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label={
            hasLoadedOnce
              ? "Updating filtered appointments"
              : "Loading your appointments"
          }
          className="space-y-4"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load your appointments"
          message={error}
          onRetry={() => setRetryTick((tick) => tick + 1)}
        />
      ) : appointments.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden="true" />}
            title="No appointments match these filters"
            description="Adjust your status or date range filters to view other requested appointments."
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
            icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
            title="No requested appointments yet"
            description="Explore available listings and submit a viewing request to schedule a property tour."
            action={
              <Link to="/properties">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
                >
                  Browse Properties
                </Button>
              </Link>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              context="requested"
              currentUserId={user?.id}
              onViewDetails={(item) => setDetailsAppointmentId(item._id)}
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
                buildSearchParamsFromMyAppointmentFilters({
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
        context="requested"
        currentUserId={user?.id}
        onClose={() => setDetailsAppointmentId(null)}
        onReschedule={setPendingReschedule}
        onCancel={setPendingCancel}
        mutatingAppointmentId={mutatingAppointmentId}
        refreshTrigger={detailRefreshTrigger}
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
