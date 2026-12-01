import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const DashboardOverviewPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Overview
        </Badge>
        <CardTitle>Dashboard Overview</CardTitle>
        <CardDescription>
          Live property and appointment dashboard metrics will be connected in
          a future phase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary">
          Protected workspace route{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            /dashboard
          </code>{" "}
          is ready and compatible with appointment notification links.
        </p>
      </CardContent>
    </Card>
  );
};
