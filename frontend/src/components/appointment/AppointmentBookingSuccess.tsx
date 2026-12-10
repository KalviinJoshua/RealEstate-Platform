import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  Copy,
  Info,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Appointment } from "../../types/appointment.ts";
import { formatAppointmentDateTime } from "../../utils/appointmentValidation.ts";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../common/index.ts";

export interface AppointmentBookingSuccessProps {
  appointment: Appointment;
  propertyTitle: string;
  isAuthenticated: boolean;
}

export const AppointmentBookingSuccess = ({
  appointment,
  propertyTitle,
  isAuthenticated,
}: AppointmentBookingSuccessProps) => {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  const handleCopyReference = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        setCopyStatus("failed");
        return;
      }
      await navigator.clipboard.writeText(appointment._id);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>Request Submitted</span>
          </span>
          <Badge variant="warning">Pending Confirmation</Badge>
        </div>
        <CardTitle>Viewing Request Received</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <Alert variant="info" title="Awaiting owner confirmation">
          Your request is currently <strong>pending</strong>. The property owner
          must review and confirm this appointment before it is finalized. An
          email notification may be sent to the contact address on record.
        </Alert>

        <dl className="space-y-3 rounded-xl border border-border bg-background/70 p-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-secondary">
              Appointment Reference ID
            </dt>
            <dd className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <code className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-primary break-all">
                {appointment._id}
              </code>
              <button
                type="button"
                onClick={handleCopyReference}
                aria-label="Copy appointment reference ID"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {copyStatus === "copied" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </dd>
            {copyStatus === "failed" && (
              <p role="status" className="mt-1 text-xs text-warning">
                Clipboard access is unavailable. Please select and copy the ID
                manually.
              </p>
            )}
          </div>

          <div className="border-t border-border pt-3">
            <dt className="text-xs font-medium text-secondary">Property</dt>
            <dd className="mt-0.5 font-semibold text-primary">
              {propertyTitle}
            </dd>
          </div>

          <div className="border-t border-border pt-3">
            <dt className="text-xs font-medium text-secondary">Visitor</dt>
            <dd className="mt-0.5 font-medium text-primary">
              {appointment.visitorName}
            </dd>
          </div>

          <div className="border-t border-border pt-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Requested Date &amp; Time</span>
            </dt>
            <dd className="mt-0.5 font-medium text-primary">
              {formatAppointmentDateTime(appointment.appointmentDate)}
            </dd>
            <p className="mt-1 text-xs text-secondary">
              Notification emails may display this time in the marketplace&apos;s
              configured timezone.
            </p>
          </div>
        </dl>

        {isAuthenticated ? (
          <Link to="/dashboard/appointments" className="block">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              View My Appointments
            </Button>
          </Link>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-border bg-slate-50 px-3.5 py-2.5 text-xs text-secondary">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>
                Guest self-service appointment cancellation or rescheduling is
                not currently supported. Keep your reference ID for your
                records.
              </span>
            </div>

            <Link to="/properties" className="block">
              <Button
                variant="outline"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Browse More Properties
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
