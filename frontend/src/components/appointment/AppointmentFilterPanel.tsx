import { useId, useMemo } from "react";
import { Globe, RotateCcw, Search } from "lucide-react";
import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
} from "../../types/appointment.ts";
import { formatAppointmentStatusLabel } from "../../utils/appointmentPermissions.ts";
import { getLocalTimezoneDisplay } from "../../utils/appointmentValidation.ts";
import {
  Button,
  Card,
  CardContent,
  Input,
  Select,
  type SelectOption,
} from "../common/index.ts";

export interface AppointmentFilterPanelProps {
  status: AppointmentStatus | "";
  fromDate: string;
  toDate: string;
  dateRangeError?: string;
  hasActiveFilters: boolean;
  onStatusChange: (status: AppointmentStatus | "") => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onResetFilters: () => void;
  showPropertyFilter?: boolean;
  propertyId?: string;
  propertyOptions?: readonly SelectOption[];
  isLoadingProperties?: boolean;
  propertyFilterError?: string;
  propertySearchQuery?: string;
  onPropertySearchQueryChange?: (value: string) => void;
  onPropertyChange?: (propertyId: string) => void;
  hasMoreProperties?: boolean;
  totalOwnedProperties?: number;
  onLoadMoreProperties?: () => void;
  isLoadingMoreProperties?: boolean;
}

export const AppointmentFilterPanel = ({
  status,
  fromDate,
  toDate,
  dateRangeError,
  hasActiveFilters,
  onStatusChange,
  onFromDateChange,
  onToDateChange,
  onResetFilters,
  showPropertyFilter = false,
  propertyId = "",
  propertyOptions = [],
  isLoadingProperties = false,
  propertyFilterError,
  propertySearchQuery = "",
  onPropertySearchQueryChange,
  onPropertyChange,
  hasMoreProperties = false,
  totalOwnedProperties,
  onLoadMoreProperties,
  isLoadingMoreProperties = false,
}: AppointmentFilterPanelProps) => {
  const statusId = useId();
  const fromDateId = useId();
  const toDateId = useId();
  const propertySelectId = useId();
  const propertySearchId = useId();

  const timezoneLabel = useMemo(() => getLocalTimezoneDisplay(), []);

  const statusOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "All statuses" },
      ...APPOINTMENT_STATUSES.map((item) => ({
        value: item,
        label: formatAppointmentStatusLabel(item),
      })),
    ],
    []
  );

  const showPropertySearchControls =
    showPropertyFilter &&
    ((typeof totalOwnedProperties === "number" && totalOwnedProperties > 50) ||
      propertySearchQuery.trim().length > 0);

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div
          className={
            showPropertyFilter
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              : "grid grid-cols-1 gap-3 sm:grid-cols-3"
          }
        >
          <Select
            id={statusId}
            label="Status"
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value as AppointmentStatus | "")
            }
            options={statusOptions}
          />

          <Input
            id={fromDateId}
            type="date"
            label="From date"
            value={fromDate}
            onChange={(event) => onFromDateChange(event.target.value)}
            aria-invalid={dateRangeError ? true : undefined}
          />

          <Input
            id={toDateId}
            type="date"
            label="To date"
            value={toDate}
            onChange={(event) => onToDateChange(event.target.value)}
            error={dateRangeError}
          />

          {showPropertyFilter && onPropertyChange && (
            <Select
              id={propertySelectId}
              label="Property"
              value={propertyId}
              disabled={isLoadingProperties}
              onChange={(event) => onPropertyChange(event.target.value)}
              options={propertyOptions}
              error={propertyFilterError}
            />
          )}
        </div>

        {showPropertySearchControls && onPropertySearchQueryChange && (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <label htmlFor={propertySearchId} className="sr-only">
                Search owned properties for filter
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-secondary"
                aria-hidden="true"
              />
              <input
                id={propertySearchId}
                type="search"
                value={propertySearchQuery}
                onChange={(event) =>
                  onPropertySearchQueryChange(event.target.value)
                }
                placeholder="Search owned properties..."
                className="block h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-xs text-primary placeholder:text-secondary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {hasMoreProperties && onLoadMoreProperties && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isLoadingMoreProperties}
                onClick={onLoadMoreProperties}
              >
                Load more properties
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
          <p className="flex items-center gap-1.5 text-xs text-secondary">
            <Globe className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            <span>
              Date filters use local calendar-day boundaries (
              <strong className="font-medium text-primary">
                {timezoneLabel}
              </strong>
              ).
            </span>
          </p>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              className="self-start sm:self-auto"
            >
              Reset Filters
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
