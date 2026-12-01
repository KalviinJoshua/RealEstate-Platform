import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";
import { useAuth } from "../../hooks/useAuth.ts";

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <Card>
      <CardHeader>
        <Badge variant="neutral" className="mb-2">
          Account
        </Badge>
        <CardTitle>Profile Settings</CardTitle>
        <CardDescription>
          Authenticated account profile details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {user ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-secondary">Full Name</dt>
              <dd className="text-primary">{user.fullName}</dd>
            </div>
            <div>
              <dt className="font-medium text-secondary">Email</dt>
              <dd className="text-primary">{user.email}</dd>
            </div>
            <div>
              <dt className="font-medium text-secondary">Role</dt>
              <dd className="capitalize text-primary">{user.role}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-secondary">
            Profile details will appear here when signed in.
          </p>
        )}
      </CardContent>
    </Card>
  );
};
