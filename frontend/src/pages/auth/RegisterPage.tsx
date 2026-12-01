import { Link } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";

export const RegisterPage = () => {
  return (
    <Card>
      <CardHeader>
        <Badge variant="primary" className="mb-2">
          Authentication
        </Badge>
        <CardTitle>Create Account</CardTitle>
        <CardDescription>
          User registration form will be implemented in the next frontend phase.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-secondary">
          Connected to AuthLayout and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-primary">
            POST /api/auth/register
          </code>
          .
        </p>
        <p className="text-sm text-secondary">
          Already registered?{" "}
          <Link to="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
