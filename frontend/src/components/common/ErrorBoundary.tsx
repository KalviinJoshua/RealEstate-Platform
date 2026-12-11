import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { Button } from "./Button.tsx";
import { Container } from "./Container.tsx";

export interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected rendering errors without exposing internal error details or stack traces.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Intentionally suppressed from UI to avoid exposing internal details.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  private handleReturnHome = (): void => {
    this.setState({ hasError: false });
    window.location.assign("/");
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-background py-12 text-primary">
        <Container>
          <div
            role="alert"
            className="mx-auto max-w-lg rounded-xl border border-border bg-surface p-6 text-center shadow-xs sm:p-8"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-error">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-secondary">
              An unexpected display issue occurred while rendering this page.
              You can retry or return to the homepage.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="primary"
                onClick={this.handleReset}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Try again
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={this.handleReturnHome}
                leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}
              >
                Return to Home
              </Button>
            </div>
          </div>
        </Container>
      </div>
    );
  }
}
