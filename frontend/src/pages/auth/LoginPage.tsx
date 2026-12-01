import { Link, useLocation } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";
import { sanitizeInternalRedirect } from "../../utils/redirect.ts";

interface LoginLocationState {
  from?: string;
}

export const LoginPage = () => {
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const intendedDestination = sanitizeInternalRedirect(state?.from, "/dashboard");

  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Authentication
        </Badge>
        <CardTitle>Sign In</CardTitle>
        <CardDescription>
          Account login will be implemented in the next frontend phase.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-secondary">
          Post-login destination validated:{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            {intendedDestination}
          </code>
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link to="/forgot-password" className="text-accent hover:underline">
            Forgot password?
          </Link>
          <Link to="/register" className="text-accent hover:underline">
            Create an account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};
