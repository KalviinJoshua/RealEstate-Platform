import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../components/common/index.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { sanitizeInternalRedirect } from "../utils/redirect.ts";

export const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner size="lg" label="Restoring session" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const requestedPath = `${location.pathname}${location.search}${location.hash}`;
    const safeFrom = sanitizeInternalRedirect(requestedPath, "/dashboard");

    return <Navigate to="/login" state={{ from: safeFrom }} replace />;
  }

  return <Outlet />;
};
