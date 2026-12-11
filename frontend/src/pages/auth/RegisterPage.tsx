import { useId, useRef, useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AuthFormError,
  AuthFormHeader,
  PasswordInput,
  PasswordRequirements,
  PasswordStrengthIndicator,
} from "../../components/auth/index.ts";
import {
  Button,
  Card,
  CardContent,
  CardFooter,
  Input,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import {
  MAX_FULL_NAME_LENGTH,
  normalizeEmail,
  parseAuthApiError,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateNewPassword,
  validatePhone,
} from "../../utils/authValidation.ts";
import {
  getIntendedRedirect,
  getPreservedRedirectState,
} from "../../utils/redirect.ts";

interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

export const RegisterPage = () => {
  useDocumentTitle("Create Account | RealEstate Platform");
  const { register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const intendedDestination = getIntendedRedirect(location, "/dashboard");
  const preservedRedirectState = getPreservedRedirectState(location);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const fullNameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const requirementsId = useId();

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    if (formError) setFormError("");
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    const nextErrors: RegisterFieldErrors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      phone: validatePhone(phone),
      password: validateNewPassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };

    if (
      nextErrors.fullName ||
      nextErrors.email ||
      nextErrors.phone ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setFieldErrors(nextErrors);
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError("");

    const trimmedPhone = phone.trim();

    try {
      await register({
        fullName: fullName.trim(),
        email: normalizeEmail(email),
        password,
        ...(trimmedPhone.length > 0 ? { phone: trimmedPhone } : {}),
      });
      navigate(intendedDestination, { replace: true });
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        "Unable to create your account. Please try again."
      );
      setFieldErrors({
        fullName: parsed.fieldErrors.fullName,
        email: parsed.fieldErrors.email,
        phone: parsed.fieldErrors.phone,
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
          eyebrow="Get Started"
          icon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
          title="Create your account"
          description="Join RealEstate Platform to browse listings, save properties, and book viewings."
        />

        <AuthFormError
          error={formError}
          onDismiss={() => setFormError("")}
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id={fullNameId}
            name="fullName"
            type="text"
            autoComplete="name"
            maxLength={MAX_FULL_NAME_LENGTH}
            label="Full name"
            placeholder="Alex Morgan"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              clearFieldError("fullName");
            }}
            error={fieldErrors.fullName}
            disabled={isSubmitting}
            required
          />

          <Input
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            label="Email address"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError("email");
            }}
            error={fieldErrors.email}
            disabled={isSubmitting}
            required
          />

          <Input
            id={phoneId}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            label="Phone number (optional)"
            placeholder="+1 (555) 234-5678"
            helperText="Used by listing agents only when you book a property viewing."
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              clearFieldError("phone");
            }}
            error={fieldErrors.phone}
            disabled={isSubmitting}
          />

          <div className="space-y-2.5">
            <PasswordInput
              id={passwordId}
              name="password"
              autoComplete="new-password"
              label="Password"
              placeholder="Create a password"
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
            label="Confirm password"
            placeholder="Re-enter your password"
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
            variant="secondary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
            className="mt-2"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="text-center text-sm text-secondary">
        Already have an account?{" "}
        <Link
          to="/login"
          state={preservedRedirectState}
          className="rounded font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
};
