import { useId, useRef, useState, type FormEvent } from "react";
import { KeyRound, LogIn } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AuthFormError,
  AuthFormHeader,
  PasswordInput,
} from "../../components/auth/index.ts";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardFooter,
  Input,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import {
  normalizeEmail,
  parseAuthApiError,
  validateEmail,
  validateLoginPassword,
} from "../../utils/authValidation.ts";
import {
  getIntendedRedirect,
  getPreservedRedirectState,
} from "../../utils/redirect.ts";

interface LoginLocationState {
  from?: string;
  resetSuccessMessage?: string;
}

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export const LoginPage = () => {
  useDocumentTitle("Sign In | RealEstate Platform");
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = location.state as LoginLocationState | null;
  const intendedDestination = getIntendedRedirect(location, "/dashboard");
  const preservedRedirectState = getPreservedRedirectState(location);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [resetBanner, setResetBanner] = useState<string | null>(
    typeof locationState?.resetSuccessMessage === "string"
      ? locationState.resetSuccessMessage
      : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const emailId = useId();
  const passwordId = useId();

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (formError) setFormError("");
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (formError) setFormError("");
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    const emailError = validateEmail(email);
    const passwordError = validateLoginPassword(password);

    if (emailError || passwordError) {
      setFieldErrors({
        email: emailError,
        password: passwordError,
      });
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError("");
    setResetBanner(null);

    try {
      await login({
        email: normalizeEmail(email),
        password,
      });
      navigate(intendedDestination, { replace: true });
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        "Unable to sign in. Please check your credentials and try again."
      );
      setFieldErrors({
        email: parsed.fieldErrors.email,
        password: parsed.fieldErrors.password,
      });
      setFormError(parsed.formError);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <AuthFormHeader
          eyebrow="Account Access"
          icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
          title="Sign in to your account"
          description="Access your saved properties, listings, and viewing appointments."
        />

        {resetBanner && (
          <Alert
            variant="success"
            onDismiss={() => setResetBanner(null)}
          >
            {resetBanner}
          </Alert>
        )}

        <AuthFormError
          error={formError}
          onDismiss={() => setFormError("")}
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            label="Email address"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => handleEmailChange(event.target.value)}
            error={fieldErrors.email}
            disabled={isSubmitting}
            required
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={passwordId}
                className="block text-sm font-medium text-primary"
              >
                Password
                <span aria-hidden="true" className="ml-0.5 text-error">
                  *
                </span>
              </label>
              <Link
                to="/forgot-password"
                className="rounded text-xs font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Forgot password?
              </Link>
            </div>

            <PasswordInput
              id={passwordId}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => handlePasswordChange(event.target.value)}
              error={fieldErrors.password}
              disabled={isSubmitting}
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            leftIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
            className="mt-2"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="text-center text-sm text-secondary">
        Don&apos;t have an account?{" "}
        <Link
          to="/register"
          state={preservedRedirectState}
          className="rounded font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Create an account
        </Link>
      </CardFooter>
    </Card>
  );
};
