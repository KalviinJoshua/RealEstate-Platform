import { useEffect, useId, useRef, useState } from "react";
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
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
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
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarId = useId();
  const openSidebarBtnRef = useRef<HTMLButtonElement>(null);
  const closeSidebarBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!sidebarOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeSidebarBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSidebarOpen(false);
        openSidebarBtnRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  const handleLogout = () => {
    logout();
    setSidebarOpen(false);
    navigate("/");
  };

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-background text-primary">
      <a
        href="#dashboard-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-accent"
      >
        Skip to main content
      </a>

      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        id={sidebarId}
        aria-label="Dashboard navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            to="/"
            className="inline-flex min-w-0 items-center gap-2 rounded-md font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate text-base">RealEstate</span>
          </Link>

          <button
            ref={closeSidebarBtnRef}
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              openSidebarBtnRef.current?.focus();
            }}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-secondary hover:bg-slate-100 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Dashboard sections"
          className="flex-1 space-y-1 overflow-y-auto p-4"
        >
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
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          {user && (
            <div className="mb-3 min-w-0 rounded-lg bg-background px-3 py-2">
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={openSidebarBtnRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-expanded={sidebarOpen}
              aria-controls={sidebarId}
              aria-label="Open sidebar"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-semibold text-primary">
              Account Dashboard
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/"
              className="hidden rounded text-sm font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline"
            >
              Home
            </Link>
            <Link
              to="/properties"
              className="rounded text-xs font-semibold text-accent transition-colors hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              Browse Properties
            </Link>
          </div>
        </header>

        <main
          id="dashboard-main-content"
          tabIndex={-1}
          className="flex-1 p-4 focus:outline-none sm:p-6 lg:p-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};
