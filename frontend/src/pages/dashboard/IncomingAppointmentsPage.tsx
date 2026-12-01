import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const IncomingAppointmentsPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Incoming Requests
        </Badge>
        <CardTitle>Incoming Appointments</CardTitle>
        <CardDescription>
          Owner incoming appointment management will be implemented in a future
          phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Backed by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            GET /api/appointments/incoming
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            PATCH /api/appointments/:id/status
          </code>
          .
        </p>
      </CardContent>
    </Card>
  );
};
