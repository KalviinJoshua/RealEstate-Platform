import { Building2, Home, LifeBuoy, Search } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Container,
} from "../../components/common/index.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";

export const NotFoundPage = () => {
  useDocumentTitle("Page Not Found | RealEstate Platform");

  return (
    <Container className="py-16 sm:py-20">
      <Card className="mx-auto max-w-lg">
        <CardContent className="p-6 text-center sm:p-10">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>

          <Badge variant="warning" className="mb-3">
            404 — Page Not Found
          </Badge>

          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            We could not find that page
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
            The address you requested does not match an active page on
            RealEstate Platform, or the link may have changed.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/">
              <Button
                variant="primary"
                leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}
              >
                Return to Home
              </Button>
            </Link>

            <Link to="/properties">
              <Button
                variant="outline"
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              >
                Browse Properties
              </Button>
            </Link>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Visit Support &amp; Help</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </Container>
  );
};
