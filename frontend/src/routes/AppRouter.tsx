import { Route, Routes } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout.tsx";
import { DashboardLayout } from "../layouts/DashboardLayout.tsx";
import { MainLayout } from "../layouts/MainLayout.tsx";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage.tsx";
import { LoginPage } from "../pages/auth/LoginPage.tsx";
import { RegisterPage } from "../pages/auth/RegisterPage.tsx";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage.tsx";
import { CreatePropertyPage } from "../pages/dashboard/CreatePropertyPage.tsx";
import { DashboardOverviewPage } from "../pages/dashboard/DashboardOverviewPage.tsx";
import { EditPropertyPage } from "../pages/dashboard/EditPropertyPage.tsx";
import { IncomingAppointmentsPage } from "../pages/dashboard/IncomingAppointmentsPage.tsx";
import { MyAppointmentsPage } from "../pages/dashboard/MyAppointmentsPage.tsx";
import { MyPropertiesPage } from "../pages/dashboard/MyPropertiesPage.tsx";
import { ProfilePage } from "../pages/dashboard/ProfilePage.tsx";
import { PropertiesPage } from "../pages/property/PropertiesPage.tsx";
import { PropertyDetailPage } from "../pages/property/PropertyDetailPage.tsx";
import { AboutPage } from "../pages/public/AboutPage.tsx";
import { ContactPage } from "../pages/public/ContactPage.tsx";
import { HomePage } from "../pages/public/HomePage.tsx";
import { NotFoundPage } from "../pages/public/NotFoundPage.tsx";
import { GuestOnlyRoute } from "./GuestOnlyRoute.tsx";
import { ProtectedRoute } from "./ProtectedRoute.tsx";

export const AppRouter = () => {
  return (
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
  );
};
