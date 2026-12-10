import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../components/common/index.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { getIntendedRedirect } from "../utils/redirect.ts";

export const GuestOnlyRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Spinner size="lg" label="Checking session" />
      </div>
    );
  }

  if (isAuthenticated) {
    const destination = getIntendedRedirect(location, "/dashboard");
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
};
