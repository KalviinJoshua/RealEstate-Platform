import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const MyAppointmentsPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Appointments
        </Badge>
        <CardTitle>My Appointments</CardTitle>
        <CardDescription>
          Requested property viewing appointments and rescheduling/cancellation
          controls will be implemented in a future phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Backed by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            GET /api/appointments/my-appointments
          </code>
          .
        </p>
      </CardContent>
    </Card>
  );
};
