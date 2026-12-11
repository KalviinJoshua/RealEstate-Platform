import { ArrowLeft, Building2, ShieldCheck } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { Container } from "../components/common/index.ts";

export const AuthLayout = () => {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-primary">
      <a
        href="#auth-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-accent"
      >
        Skip to main content
      </a>

      <header className="border-b border-border bg-surface">
        <Container>
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
            <Link
              to="/"
              className="inline-flex min-w-0 items-center gap-2 rounded-md text-base font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:gap-2.5 sm:text-lg"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white shadow-xs">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="truncate">RealEstate Platform</span>
            </Link>

            <Link
              to="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </Container>
      </header>

      <main
        id="auth-main-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center px-4 py-8 focus:outline-none sm:px-6 sm:py-12"
      >
        <div className="w-full max-w-[460px]">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-border bg-surface py-4">
        <Container>
          <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-secondary sm:flex-row sm:text-left">
            <span>
              &copy; {new Date().getFullYear()} RealEstate Platform. All rights
              reserved.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Encrypted session authentication</span>
            </span>
          </div>
        </Container>
      </footer>
    </div>
  );
};
