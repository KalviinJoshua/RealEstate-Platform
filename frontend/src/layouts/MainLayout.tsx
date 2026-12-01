import { useState } from "react";
import { Building2, LogOut, Menu, X } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button, Container } from "../components/common/index.ts";
import { useAuth } from "../hooks/useAuth.ts";
import { cn } from "../utils/cn.ts";

const PUBLIC_NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/properties", label: "Browse Properties", end: false },
  { to: "/about", label: "About", end: false },
  { to: "/contact", label: "Contact", end: false },
] as const;

export const MainLayout = () => {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xs">
        <Container>
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>RealEstate Platform</span>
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
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      isActive
                        ? "bg-slate-100 text-primary"
                        : "text-secondary hover:bg-slate-50 hover:text-primary"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              {!isLoading && isAuthenticated ? (
                <>
                  <Link to="/dashboard">
                    <Button variant="outline" size="sm">
                      Dashboard
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                  >
                    Logout
                  </Button>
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
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-border py-4 md:hidden">
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1"
              >
                {PUBLIC_NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-slate-100 text-primary"
                          : "text-secondary hover:bg-slate-50 hover:text-primary"
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                {!isLoading && isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button variant="outline" fullWidth>
                        Dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      fullWidth
                      onClick={handleLogout}
                      leftIcon={
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Logout
                    </Button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button variant="outline" fullWidth>
                        Login
                      </Button>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button variant="secondary" fullWidth>
                        Register
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </Container>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface">
        <Container className="py-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-semibold text-primary">
                <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>RealEstate Platform</span>
              </div>
              <p className="text-sm text-secondary">
                Modern property discovery, listing management, and viewing
                appointments.
              </p>
            </div>

            <div className="flex flex-wrap gap-6 text-sm text-secondary">
              <Link to="/properties" className="hover:text-primary">
                Properties
              </Link>
              <Link to="/about" className="hover:text-primary">
                About
              </Link>
              <Link to="/contact" className="hover:text-primary">
                Contact
              </Link>
            </div>
          </div>

          <div className="mt-8 border-t border-border pt-6 text-xs text-secondary">
            &copy; {new Date().getFullYear()} RealEstate Platform. All rights
            reserved.
          </div>
        </Container>
      </footer>
    </div>
  );
};
