import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ChevronDown,
  HelpCircle,
  Info,
  KeyRound,
  LifeBuoy,
  UserCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import { cn } from "../../utils/cn.ts";

interface SupportFaqItem {
  id: string;
  question: string;
  answer: string;
}

const SUPPORT_FAQS: readonly SupportFaqItem[] = [
  {
    id: "guest-vs-account-booking",
    question: "Can I book a property viewing without creating an account?",
    answer:
      "Yes. You can submit a viewing request as a guest on any available property detail page. However, guest self-service rescheduling or cancellation is not supported—if you want to track, reschedule, or cancel your viewing requests online, sign in before submitting your request.",
  },
  {
    id: "listing-not-visible",
    question: "Why does a property no longer appear in public search?",
    answer:
      "Public search results only display properties with status Available. If a listing is marked Sold, Rented, or Inactive by its owner, it is hidden from public browsing while remaining visible in the owner's My Properties dashboard.",
  },
  {
    id: "password-reset-expiry",
    question: "How does password recovery work if I cannot sign in?",
    answer:
      "Use the Forgot Password page to enter your account email address. If an account exists for that email, password reset instructions are issued and reset links expire after 15 minutes for security. Completing a reset signs out prior active sessions.",
  },
  {
    id: "image-upload-limits",
    question: "What are the image limits and file formats for property listings?",
    answer:
      "Each property listing supports up to 4 images in JPEG, PNG, or WebP format, up to 5 MB per file. From Edit Property, owners can upload additional photos, reorder them, assign a cover photo, or delete existing images.",
  },
  {
    id: "reschedule-pending",
    question: "Why did a confirmed appointment change back to Pending?",
    answer:
      "Whenever an appointment is rescheduled to a new date or time, its status automatically returns to Pending so the property owner can review and re-confirm the updated viewing slot.",
  },
] as const;

export const ContactPage = () => {
  useDocumentTitle("Contact & Help | RealEstate Platform");
  const { isAuthenticated } = useAuth();
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    SUPPORT_FAQS[0].id
  );

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-background pb-16">
      {/* Header Banner */}
      <section className="border-b border-border bg-primary text-white">
        <Container className="py-12 sm:py-16">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-100 uppercase">
              <LifeBuoy className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
              <span>Support &amp; Help Center</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Contact and Support Guidance
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Find self-service answers and direct navigation for account
              access, property listings, and viewing appointments on RealEstate
              Platform.
            </p>
          </div>
        </Container>
      </section>

      <Container className="mt-10 space-y-10">
        {/* Transparent Availability Notice */}
        <Alert
          variant="info"
          title="Online contact form submission is not currently available"
        >
          <p className="leading-relaxed">
            RealEstate Platform does not currently offer an online support
            ticket form or direct email inbox. Please use the self-service
            guides and direct platform links below to resolve account, listing,
            or appointment tasks.
          </p>
        </Alert>

        {/* Topic Guidance Cards */}
        <section
          aria-labelledby="support-topics-heading"
          className="space-y-5"
        >
          <div>
            <h2
              id="support-topics-heading"
              className="text-2xl font-bold tracking-tight text-primary"
            >
              Guidance by topic
            </h2>
            <p className="mt-1 text-sm text-secondary">
              Jump directly to the workflow that matches what you need help
              with.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Account Issues */}
            <Card className="flex h-full flex-col">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-accent">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>Account &amp; Access Issues</CardTitle>
                <CardDescription>
                  Sign-in help, registration, password recovery, and profile
                  details.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-5 text-sm text-secondary">
                <ul className="list-disc space-y-2 pl-4 leading-relaxed">
                  <li>
                    Reset a forgotten password using your registered email
                    address; reset links expire after 15 minutes.
                  </li>
                  <li>
                    Review your name, email, role, and optional phone number on
                    your Profile page after signing in.
                  </li>
                  <li>
                    If your session expires, sign in again to access protected
                    dashboard pages.
                  </li>
                </ul>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link to="/forgot-password">
                    <Button variant="outline" size="sm">
                      Forgot Password
                    </Button>
                  </Link>
                  {isAuthenticated ? (
                    <Link to="/dashboard/profile">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={
                          <UserCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Go to Profile
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/login">
                      <Button variant="primary" size="sm">
                        Sign In
                      </Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Property Listing Issues */}
            <Card className="flex h-full flex-col">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-primary">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>Property Listing Issues</CardTitle>
                <CardDescription>
                  Publishing listings, photo uploads, and availability status
                  updates.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-5 text-sm text-secondary">
                <ul className="list-disc space-y-2 pl-4 leading-relaxed">
                  <li>
                    Only listings with status <strong>Available</strong> appear
                    in public property searches.
                  </li>
                  <li>
                    Upload up to 4 JPEG, PNG, or WebP images (5 MB max each) and
                    reorder or delete photos from Edit Property.
                  </li>
                  <li>
                    Deactivating a listing sets it to Inactive without deleting
                    its photos or appointment history.
                  </li>
                </ul>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link to="/properties">
                    <Button variant="outline" size="sm">
                      Browse Properties
                    </Button>
                  </Link>
                  <Link to="/dashboard/properties">
                    <Button variant="primary" size="sm">
                      My Properties
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Appointment Issues */}
            <Card className="flex h-full flex-col">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-success">
                  <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>Appointment Issues</CardTitle>
                <CardDescription>
                  Booking viewings, checking status, rescheduling, and
                  cancellations.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-5 text-sm text-secondary">
                <ul className="list-disc space-y-2 pl-4 leading-relaxed">
                  <li>
                    Viewing requests can be scheduled for future times up to 90
                    days ahead in your local timezone.
                  </li>
                  <li>
                    Property owners review incoming requests under Incoming
                    Appointments to confirm, reschedule, complete, or cancel.
                  </li>
                  <li>
                    Signed-in visitors can manage their submitted requests under
                    My Appointments.
                  </li>
                </ul>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link to="/dashboard/appointments">
                    <Button variant="outline" size="sm">
                      My Appointments
                    </Button>
                  </Link>
                  <Link to="/dashboard/appointments/incoming">
                    <Button variant="primary" size="sm">
                      Incoming Requests
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Frequently Asked Support Questions */}
        <section aria-labelledby="faq-heading" className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2
                id="faq-heading"
                className="flex items-center gap-2 text-2xl font-bold tracking-tight text-primary"
              >
                <HelpCircle
                  className="h-6 w-6 text-accent"
                  aria-hidden="true"
                />
                <span>Frequently Asked Support Questions</span>
              </h2>
              <p className="mt-1 text-sm text-secondary">
                Common questions about how listings, accounts, and viewing
                appointments behave.
              </p>
            </div>
            <Badge variant="neutral">{SUPPORT_FAQS.length} topics</Badge>
          </div>

          <Card>
            <CardContent className="divide-y divide-border p-0">
              {SUPPORT_FAQS.map((item) => {
                const isOpen = openFaqId === item.id;
                const panelId = `faq-panel-${item.id}`;
                const buttonId = `faq-button-${item.id}`;

                return (
                  <div key={item.id}>
                    <h3 className="text-base font-semibold text-primary">
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleFaq(item.id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:px-6"
                      >
                        <span className="min-w-0 break-words">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-secondary transition-transform duration-200",
                            isOpen && "rotate-180 text-accent"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="border-t border-border/60 bg-background/50 px-5 py-4 text-sm leading-relaxed text-secondary sm:px-6"
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>

        {/* Quick Navigation */}
        <section aria-labelledby="helpful-links-heading">
          <Card>
            <CardHeader>
              <CardTitle
                id="helpful-links-heading"
                className="flex items-center gap-2 text-lg"
              >
                <Info className="h-5 w-5 text-accent" aria-hidden="true" />
                <span>Platform Navigation</span>
              </CardTitle>
              <CardDescription>
                Direct links to available sections of RealEstate Platform.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link to="/properties">
                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Browse Properties
                </Button>
              </Link>
              <Link to="/about">
                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  About the Platform
                </Button>
              </Link>
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button
                    variant="secondary"
                    size="sm"
                    rightIcon={
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    }
                  >
                    Open Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="outline" size="sm">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="secondary" size="sm">
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        </section>
      </Container>
    </div>
  );
};
