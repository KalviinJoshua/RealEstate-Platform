import { useState } from "react";
import {
  Building2,
  CalendarCheck,
  CalendarClock,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  UserCircle,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "../components/common/index.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { cn } from "../utils/cn.ts";

const DASHBOARD_NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/dashboard/properties",
    label: "My Properties",
    icon: Home,
    end: true,
  },
  {
    to: "/dashboard/properties/new",
    label: "Add Property",
    icon: PlusCircle,
    end: false,
  },
  {
    to: "/dashboard/appointments",
    label: "My Appointments",
    icon: CalendarCheck,
    end: true,
  },
  {
    to: "/dashboard/appointments/incoming",
    label: "Incoming Appointments",
    icon: CalendarClock,
    end: false,
  },
  {
    to: "/dashboard/profile",
    label: "Profile",
    icon: UserCircle,
    end: false,
  },
] as const;

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setSidebarOpen(false);
    navigate("/");
  };

  return (
    <div className="flex min-h-screen bg-background text-primary">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        aria-label="Dashboard sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-bold text-primary"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base">RealEstate</span>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-secondary hover:bg-slate-100 hover:text-primary lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    isActive
                      ? "bg-primary text-white"
                      : "text-secondary hover:bg-slate-100 hover:text-primary"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          {user && (
            <div className="mb-3 rounded-lg bg-background px-3 py-2">
              <p className="truncate text-sm font-medium text-primary">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-secondary">{user.email}</p>
            </div>
          )}
          <Button
            variant="outline"
            fullWidth
            size="sm"
            onClick={handleLogout}
            leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          >
            Logout
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-primary hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-primary">
              Account Dashboard
            </span>
          </div>

          <Link
            to="/properties"
            className="text-sm font-medium text-accent hover:text-accent-hover"
          >
            Browse Properties
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
