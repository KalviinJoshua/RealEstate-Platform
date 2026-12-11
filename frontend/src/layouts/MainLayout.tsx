import { useEffect, useId, useRef, useState } from "react";
import {
  Building2,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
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
import { Button, Container } from "../components/common/index.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { cn } from "../utils/cn.ts";

const PUBLIC_NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/properties", label: "Properties", end: false },
  { to: "/about", label: "About", end: false },
  { to: "/contact", label: "Contact", end: false },
] as const;

const ACCOUNT_NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/dashboard/properties", label: "My Properties", icon: Home, end: false },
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
  { to: "/dashboard/profile", label: "Profile", icon: UserCircle, end: false },
] as const;

export const MainLayout = () => {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const mobileMenuId = useId();
  const accountMenuId = useId();
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const mobileNavContainerRef = useRef<HTMLDivElement>(null);
  const accountMenuContainerRef = useRef<HTMLDivElement>(null);
  const accountToggleRef = useRef<HTMLButtonElement>(null);

  // Close menus whenever the route changes (including Back/Forward navigation).
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  // Manage mobile menu Escape key and focus behavior.
  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const firstLink =
      mobileNavContainerRef.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  // Manage desktop account dropdown Escape and outside-click dismissal.
  useEffect(() => {
    if (!accountMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setAccountMenuOpen(false);
        accountToggleRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        accountMenuContainerRef.current &&
        !accountMenuContainerRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [accountMenuOpen]);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    navigate("/");
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const isDashboardRoute = location.pathname.startsWith("/dashboard");

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-accent"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xs">
        <Container>
          <div className="flex h-16 items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex min-w-0 items-center gap-2.5 rounded-md text-base font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-lg"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="truncate">RealEstate Platform</span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {PUBLIC_NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      isActive
                        ? "bg-blue-50 font-semibold text-accent"
                        : "text-secondary hover:bg-slate-100 hover:text-primary"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              {!isLoading && isAuthenticated ? (
                <>
                  <NavLink
                    to="/dashboard"
                    end
                    className={({ isActive }) =>
                      cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isActive
                          ? "border-accent/40 bg-blue-50 font-semibold text-accent"
                          : "border-border bg-surface text-primary hover:bg-slate-50"
                      )
                    }
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    <span>Dashboard</span>
                  </NavLink>

                  <div ref={accountMenuContainerRef} className="relative">
                    <button
                      ref={accountToggleRef}
                      type="button"
                      onClick={() => setAccountMenuOpen((prev) => !prev)}
                      aria-expanded={accountMenuOpen}
                      aria-controls={accountMenuId}
                      aria-haspopup="menu"
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isDashboardRoute || accountMenuOpen
                          ? "border-primary/20 bg-slate-100 text-primary"
                          : "border-border bg-surface text-primary hover:bg-slate-50"
                      )}
                    >
                      <UserCircle className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span className="max-w-[110px] truncate">
                        {user?.fullName?.split(" ")[0] || "Account"}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 text-secondary transition-transform",
                          accountMenuOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    {accountMenuOpen && (
                      <div
                        id={accountMenuId}
                        role="menu"
                        aria-label="Account navigation"
                        className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
                      >
                        {user && (
                          <div className="mb-1 border-b border-border px-3 py-2">
                            <p className="truncate text-sm font-semibold text-primary">
                              {user.fullName}
                            </p>
                            <p className="truncate text-xs text-secondary">
                              {user.email}
                            </p>
                          </div>
                        )}

                        {ACCOUNT_NAV_LINKS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              end={item.end}
                              role="menuitem"
                              onClick={() => setAccountMenuOpen(false)}
                              className={({ isActive }) =>
                                cn(
                                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                  isActive
                                    ? "bg-blue-50 font-semibold text-accent"
                                    : "text-primary hover:bg-slate-100"
                                )
                              }
                            >
                              <Icon
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </NavLink>
                          );
                        })}

                        <div className="mt-1 border-t border-border pt-1">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-error transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Logout</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="ghost" size="sm">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="secondary" size="sm">
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <button
              ref={mobileToggleRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuId}
              aria-label={
                mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div
              id={mobileMenuId}
              ref={mobileNavContainerRef}
              className="border-t border-border py-4 md:hidden"
            >
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1"
              >
                {PUBLIC_NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      cn(
                        "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isActive
                          ? "bg-blue-50 font-semibold text-accent"
                          : "text-secondary hover:bg-slate-50 hover:text-primary"
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-4 border-t border-border pt-4">
                {!isLoading && isAuthenticated ? (
                  <div className="space-y-3">
                    {user && (
                      <div className="rounded-lg bg-background px-3 py-2">
                        <p className="truncate text-sm font-semibold text-primary">
                          {user.fullName}
                        </p>
                        <p className="truncate text-xs text-secondary">
                          {user.email}
                        </p>
                      </div>
                    )}

                    <nav
                      aria-label="Mobile account navigation"
                      className="flex flex-col gap-1"
                    >
                      {ACCOUNT_NAV_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={closeMobileMenu}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                isActive
                                  ? "bg-blue-50 font-semibold text-accent"
                                  : "text-secondary hover:bg-slate-50 hover:text-primary"
                              )
                            }
                          >
                            <Icon
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </NavLink>
                        );
                      })}
                    </nav>

                    <Button
                      variant="outline"
                      fullWidth
                      onClick={handleLogout}
                      leftIcon={
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                      }
                      className="text-error hover:bg-red-50 hover:text-error"
                    >
                      Logout
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link to="/login" onClick={closeMobileMenu}>
                      <Button variant="outline" fullWidth>
                        Login
                      </Button>
                    </Link>
                    <Link to="/register" onClick={closeMobileMenu}>
                      <Button variant="secondary" fullWidth>
                        Register
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </Container>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface">
        <Container className="py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Description */}
            <div className="space-y-3 lg:col-span-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-md font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>RealEstate Platform</span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-secondary">
                Browse available residential, land, and commercial properties,
                publish listings with photos, and coordinate viewing
                appointments.
              </p>
            </div>

            {/* Navigation */}
            <div className="space-y-3 lg:col-span-2">
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Navigation
              </h2>
              <ul className="space-y-2 text-sm text-secondary">
                <li>
                  <Link
                    to="/"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    to="/properties"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Properties
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            {/* Property Discovery */}
            <div className="space-y-3 lg:col-span-3">
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Property Discovery
              </h2>
              <ul className="space-y-2 text-sm text-secondary">
                <li>
                  <Link
                    to="/properties?listingType=sale"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Properties for Sale
                  </Link>
                </li>
                <li>
                  <Link
                    to="/properties?listingType=rent"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Properties for Rent
                  </Link>
                </li>
                <li>
                  <Link
                    to="/properties?propertyType=apartment"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Apartments
                  </Link>
                </li>
                <li>
                  <Link
                    to="/properties?propertyType=house"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Houses
                  </Link>
                </li>
                <li>
                  <Link
                    to="/properties?propertyType=commercial"
                    className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Commercial Spaces
                  </Link>
                </li>
              </ul>
            </div>

            {/* Account */}
            <div className="space-y-3 lg:col-span-3">
              <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
                Account
              </h2>
              <ul className="space-y-2 text-sm text-secondary">
                {!isLoading && isAuthenticated ? (
                  <>
                    <li>
                      <Link
                        to="/dashboard"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/dashboard/properties"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        My Properties
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/dashboard/appointments"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        My Appointments
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/dashboard/appointments/incoming"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Incoming Appointments
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/dashboard/profile"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Profile
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Login
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Register
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/forgot-password"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        Forgot Password
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/dashboard/properties/new"
                        className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        List a Property
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-border pt-6 text-xs text-secondary sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} RealEstate Platform. All rights
              reserved.
            </p>
            <p>Property Discovery &amp; Viewing Appointments</p>
          </div>
        </Container>
      </footer>
    </div>
  );
};
