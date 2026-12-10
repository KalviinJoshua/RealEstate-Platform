import { useEffect, useState } from "react";
import {
  Calendar,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  Shield,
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
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";

const formatMemberSince = (isoDate?: string): string => {
  if (!isoDate) {
    return "Unavailable";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
};

export const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Profile | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const handleRefresh = async () => {
    if (isRefreshing) {
      return;
    }

    setIsRefreshing(true);
    setRefreshStatus(null);

    try {
      const updated = await refreshUser();
      if (updated) {
        setRefreshStatus({
          variant: "success",
          text: "Profile details refreshed from your account.",
        });
      } else {
        setRefreshStatus({
          variant: "error",
          text: "Unable to refresh profile details right now.",
        });
      }
    } catch {
      setRefreshStatus({
        variant: "error",
        text: "Unable to refresh profile details right now.",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Account Profile
          </h1>
          <p className="mt-1 text-sm text-secondary">
            View your registered account details and security options.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={isRefreshing}
          onClick={() => void handleRefresh()}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {isRefreshing ? "Refreshing..." : "Refresh Profile"}
        </Button>
      </div>

      {refreshStatus && (
        <Alert
          variant={refreshStatus.variant}
          onDismiss={() => setRefreshStatus(null)}
        >
          {refreshStatus.text}
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Read-only account details retrieved from your active session.
            </CardDescription>
          </div>
          {user && (
            <Badge variant="primary" className="self-start capitalize sm:self-auto">
              Role: {user.role}
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          {user ? (
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4">
                <UserCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    Full Name
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary break-words">
                    {user.fullName}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    Email Address
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary break-all">
                    {user.email}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4">
                <Phone
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    Phone Number
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary">
                    {user.phone?.trim() ? user.phone : "Not provided"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4">
                <Shield
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    Account Role
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold capitalize text-primary">
                    {user.role}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-4 sm:col-span-2">
                <Calendar
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-secondary">
                    Member Since
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-primary">
                    {formatMemberSince(user.createdAt)}
                  </dd>
                </div>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-secondary">
              Profile details will appear here when signed in.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password &amp; Account Security</CardTitle>
          <CardDescription>
            Reset your password via email if you want to update your credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-secondary">
            Requesting a password reset sends reset instructions to your
            registered email address and invalidates prior sessions once
            completed.
          </p>
          <Link to="/forgot-password" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            >
              Reset Password
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
};
