import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Spinner } from "../components/common/index.ts";
import { AuthLayout } from "../layouts/AuthLayout.tsx";
import { DashboardLayout } from "../layouts/DashboardLayout.tsx";
import { MainLayout } from "../layouts/MainLayout.tsx";
import { HomePage } from "../pages/public/HomePage.tsx";
import { GuestOnlyRoute } from "./GuestOnlyRoute.tsx";
import { ProtectedRoute } from "./ProtectedRoute.tsx";

const PropertiesPage = lazy(() =>
  import("../pages/property/PropertiesPage.tsx").then((m) => ({
    default: m.PropertiesPage,
  }))
);
const PropertyDetailPage = lazy(() =>
  import("../pages/property/PropertyDetailPage.tsx").then((m) => ({
    default: m.PropertyDetailPage,
  }))
);
const AboutPage = lazy(() =>
  import("../pages/public/AboutPage.tsx").then((m) => ({
    default: m.AboutPage,
  }))
);
const ContactPage = lazy(() =>
  import("../pages/public/ContactPage.tsx").then((m) => ({
    default: m.ContactPage,
  }))
);
const NotFoundPage = lazy(() =>
  import("../pages/public/NotFoundPage.tsx").then((m) => ({
    default: m.NotFoundPage,
  }))
);

const LoginPage = lazy(() =>
  import("../pages/auth/LoginPage.tsx").then((m) => ({
    default: m.LoginPage,
  }))
);
const RegisterPage = lazy(() =>
  import("../pages/auth/RegisterPage.tsx").then((m) => ({
    default: m.RegisterPage,
  }))
);
const ForgotPasswordPage = lazy(() =>
  import("../pages/auth/ForgotPasswordPage.tsx").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import("../pages/auth/ResetPasswordPage.tsx").then((m) => ({
    default: m.ResetPasswordPage,
  }))
);

const DashboardOverviewPage = lazy(() =>
  import("../pages/dashboard/DashboardOverviewPage.tsx").then((m) => ({
    default: m.DashboardOverviewPage,
  }))
);
const ProfilePage = lazy(() =>
  import("../pages/dashboard/ProfilePage.tsx").then((m) => ({
    default: m.ProfilePage,
  }))
);
const MyPropertiesPage = lazy(() =>
  import("../pages/dashboard/MyPropertiesPage.tsx").then((m) => ({
    default: m.MyPropertiesPage,
  }))
);
const CreatePropertyPage = lazy(() =>
  import("../pages/dashboard/CreatePropertyPage.tsx").then((m) => ({
    default: m.CreatePropertyPage,
  }))
);
const EditPropertyPage = lazy(() =>
  import("../pages/dashboard/EditPropertyPage.tsx").then((m) => ({
    default: m.EditPropertyPage,
  }))
);
const MyAppointmentsPage = lazy(() =>
  import("../pages/dashboard/MyAppointmentsPage.tsx").then((m) => ({
    default: m.MyAppointmentsPage,
  }))
);
const IncomingAppointmentsPage = lazy(() =>
  import("../pages/dashboard/IncomingAppointmentsPage.tsx").then((m) => ({
    default: m.IncomingAppointmentsPage,
  }))
);

const RouteLoadingFallback = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-[40vh] items-center justify-center p-8"
  >
    <div className="flex items-center gap-3 text-sm font-medium text-secondary">
      <Spinner size="md" />
      <span>Loading page...</span>
    </div>
  </div>
);

export const AppRouter = () => {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/properties/:id" element={<PropertyDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardOverviewPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="properties" element={<MyPropertiesPage />} />
          <Route path="properties/new" element={<CreatePropertyPage />} />
          <Route path="properties/:id/edit" element={<EditPropertyPage />} />
          <Route path="appointments" element={<MyAppointmentsPage />} />
          <Route
            path="appointments/incoming"
            element={<IncomingAppointmentsPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
    </Suspense>
  );
};
