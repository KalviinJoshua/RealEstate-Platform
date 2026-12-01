import { Home, Search } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Container,
} from "../../components/common/index.ts";

export const NotFoundPage = () => {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-lg text-center">
        <Badge variant="warning" className="mb-4">
          404 Error
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button
              variant="primary"
              leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}
            >
              Go Home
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
      </div>
    </Container>
  );
};
