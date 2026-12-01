import { ArrowLeft, Building2 } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { Container } from "../components/common/index.ts";

export const AuthLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <header className="border-b border-border bg-surface">
        <Container>
          <div className="flex h-16 items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>RealEstate Platform</span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </Container>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-border bg-surface py-4 text-center text-xs text-secondary">
        &copy; {new Date().getFullYear()} RealEstate Platform. Secure account
        access.
      </footer>
    </div>
  );
};
