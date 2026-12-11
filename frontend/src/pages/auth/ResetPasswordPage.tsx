import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AuthFormError,
  AuthFormHeader,
  PasswordInput,
  PasswordRequirements,
  PasswordStrengthIndicator,
} from "../../components/auth/index.ts";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardFooter,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import { authService } from "../../services/authService.ts";
import {
  isValidResetToken,
  parseAuthApiError,
  validateConfirmPassword,
  validateNewPassword,
} from "../../utils/authValidation.ts";

interface ResetFieldErrors {
  password?: string;
  confirmPassword?: string;
}

export const ResetPasswordPage = () => {
  useDocumentTitle("Reset Password | RealEstate Platform");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const rawToken = searchParams.get("token");
  const tokenIsValid = isValidResetToken(rawToken);
  const normalizedToken = tokenIsValid ? rawToken.trim() : "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const passwordId = useId();
  const confirmPasswordId = useId();
  const requirementsId = useId();

  useEffect(() => {
    const existingMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="referrer"]'
    );
    const previousContent = existingMeta?.getAttribute("content") ?? null;
    const meta = existingMeta ?? document.createElement("meta");
    meta.setAttribute("name", "referrer");
    meta.setAttribute("content", "no-referrer");

    if (!existingMeta) {
      document.head.appendChild(meta);
    }

    return () => {
      if (existingMeta) {
        if (previousContent !== null) {
          existingMeta.setAttribute("content", previousContent);
        } else {
          existingMeta.removeAttribute("content");
        }
      } else {
        meta.remove();
      }
    };
  }, []);

  const clearFieldError = (field: keyof ResetFieldErrors) => {
    if (formError) setFormError("");
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!tokenIsValid || submittingRef.current || isSubmitting) {
      return;
    }

    const passwordError = validateNewPassword(password);
    const confirmPasswordError = validateConfirmPassword(
      password,
      confirmPassword
    );

    if (passwordError || confirmPasswordError) {
      setFieldErrors({
        password: passwordError,
        confirmPassword: confirmPasswordError,
      });
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError("");

    try {
      await authService.resetPassword({
        token: normalizedToken,
        password,
      });

      // Password reset invalidates all prior JWTs on the backend; clear any local session.
      logout();

      navigate("/login", {
        replace: true,
        state: {
          resetSuccessMessage:
            "Your password has been reset. Please sign in with your new password.",
        },
      });
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        "Unable to reset your password. Please request a new reset link."
      );
      setFieldErrors({
        password: parsed.fieldErrors.password,
      });
      setFormError(parsed.formError);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!tokenIsValid) {
    return (
      <Card className="shadow-sm">
        <CardContent className="space-y-6 p-6 sm:p-8">
          <AuthFormHeader
            eyebrow="Account Recovery"
            icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            title="Invalid reset link"
            description="This password reset link is missing or malformed."
          />

          <Alert variant="error" title="Reset token unavailable">
            For security, password reset links require a valid verification token
            and expire after 15 minutes. Request a new link to continue.
          </Alert>

          <Link to="/forgot-password" rel="noreferrer" className="block">
            <Button variant="primary" size="lg" fullWidth>
              Request a new reset link
            </Button>
          </Link>
        </CardContent>

        <CardFooter className="flex items-center justify-center text-sm text-secondary">
          <Link
            to="/login"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <AuthFormHeader
          eyebrow="Account Recovery"
          icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
          title="Set a new password"
          description="Choose a strong new password for your account. Resetting your password signs out existing sessions."
        />

        <AuthFormError
          error={formError}
          onDismiss={() => setFormError("")}
        />

        {formError && (
          <p className="text-xs text-secondary">
            Need a fresh link?{" "}
            <Link
              to="/forgot-password"
              rel="noreferrer"
              className="font-medium text-accent hover:underline"
            >
              Request another password reset
            </Link>
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2.5">
            <PasswordInput
              id={passwordId}
              name="password"
              autoComplete="new-password"
              label="New password"
              placeholder="Enter your new password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
                if (fieldErrors.confirmPassword) {
                  clearFieldError("confirmPassword");
                }
              }}
              error={fieldErrors.password}
              aria-describedby={requirementsId}
              disabled={isSubmitting}
              required
            />

            <PasswordStrengthIndicator password={password} />

            <PasswordRequirements id={requirementsId} password={password} />
          </div>

          <PasswordInput
            id={confirmPasswordId}
            name="confirmPassword"
            autoComplete="new-password"
            label="Confirm new password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearFieldError("confirmPassword");
            }}
            error={fieldErrors.confirmPassword}
            disabled={isSubmitting}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            className="mt-2"
          >
            {isSubmitting ? "Updating password..." : "Reset password"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex items-center justify-center text-sm text-secondary">
        <Link
          to="/login"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </CardFooter>
    </Card>
  );
};
