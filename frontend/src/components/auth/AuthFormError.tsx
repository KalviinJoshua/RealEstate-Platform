import { Alert } from "../common/index.ts";

export interface AuthFormErrorProps {
  error?: string | null;
  title?: string;
  onDismiss?: () => void;
  className?: string;
}

export const AuthFormError = ({
  error,
  title,
  onDismiss,
  className,
}: AuthFormErrorProps) => {
  if (!error) {
    return null;
  }

  return (
    <Alert
      variant="error"
      title={title}
      onDismiss={onDismiss}
      className={className}
    >
      {error}
    </Alert>
  );
};
