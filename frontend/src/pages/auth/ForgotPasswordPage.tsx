import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, MailCheck, Send } from "lucide-react";
import { Link } from "react-router-dom";
import {
  AuthFormError,
  AuthFormHeader,
} from "../../components/auth/index.ts";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardFooter,
  Input,
} from "../../components/common/index.ts";
import { authService } from "../../services/authService.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import {
  normalizeEmail,
  parseAuthApiError,
  validateEmail,
} from "../../utils/authValidation.ts";

const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for this email address, password reset instructions will be sent.";

export const ForgotPasswordPage = () => {
  useDocumentTitle("Forgot Password | RealEstate Platform");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const emailId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    const validationError = validateEmail(email);
    if (validationError) {
      setEmailError(validationError);
      setFormError("");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setEmailError(undefined);
    setFormError("");

    try {
      await authService.forgotPassword({
        email: normalizeEmail(email),
      });
      setIsSubmitted(true);
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        "Unable to process your password reset request right now. Please try again."
      );
      if (parsed.fieldErrors.email) {
        setEmailError(parsed.fieldErrors.email);
      }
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
          eyebrow="Account Recovery"
          icon={<MailCheck className="h-4 w-4" aria-hidden="true" />}
          title="Forgot your password?"
          description="Enter your email address and we will prepare password reset instructions if an account matches."
        />

        {isSubmitted ? (
          <div className="space-y-5">
            <Alert variant="success" title="Request received">
              {GENERIC_SUCCESS_MESSAGE}
            </Alert>

            <p className="text-sm leading-relaxed text-secondary">
              Please check your inbox and spam folder. Reset links expire after
              15 minutes for security.
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link to="/login" className="flex-1">
                <Button variant="primary" fullWidth>
                  Return to sign in
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsSubmitted(false);
                  setFormError("");
                  setEmailError(undefined);
                }}
              >
                Use another email
              </Button>
            </div>
          </div>
        ) : (
          <>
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
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailError) setEmailError(undefined);
                  if (formError) setFormError("");
                }}
                error={emailError}
                disabled={isSubmitting}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isSubmitting}
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                {isSubmitting ? "Submitting request..." : "Send reset instructions"}
              </Button>
            </form>
          </>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-center text-sm text-secondary">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded font-medium text-accent transition-colors hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </CardFooter>
    </Card>
  );
};
