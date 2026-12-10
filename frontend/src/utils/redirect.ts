const AUTH_ROUTE_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
] as const;

export interface AuthRedirectLocation {
  state: unknown;
  search: string;
}

export interface AuthRedirectState {
  from?: string;
}

const isRecursiveAuthRoute = (path: string): boolean => {
  const pathname = path.split(/[?#]/)[0]?.toLowerCase() ?? "";
  return AUTH_ROUTE_PATHS.some(
    (authPath) => pathname === authPath || pathname.startsWith(`${authPath}/`)
  );
};

/**
 * Validates that a post-auth redirect target is a safe internal application path,
 * blocking open-redirect payloads and recursive authentication routes.
 */
export const sanitizeInternalRedirect = (
  target: unknown,
  fallback = "/dashboard"
): string => {
  if (typeof target !== "string") {
    return fallback;
  }

  const trimmed = target.trim();
  if (!trimmed.startsWith("/")) {
    return fallback;
  }

  // Reject protocol-relative (`//evil.com`), backslash-escaped (`/\evil.com`), or control chars.
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return fallback;
  }

  if (isRecursiveAuthRoute(trimmed)) {
    return fallback;
  }

  return trimmed;
};

const extractRawRedirectTarget = (
  location: AuthRedirectLocation
): string | null => {
  if (
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    typeof (location.state as AuthRedirectState).from === "string"
  ) {
    return (location.state as AuthRedirectState).from ?? null;
  }

  const searchParams = new URLSearchParams(location.search);
  return searchParams.get("redirect");
};

export const getIntendedRedirect = (
  location: AuthRedirectLocation,
  fallback = "/dashboard"
): string => {
  const rawTarget = extractRawRedirectTarget(location);
  return sanitizeInternalRedirect(rawTarget, fallback);
};

export const getPreservedRedirectState = (
  location: AuthRedirectLocation
): AuthRedirectState | undefined => {
  const rawTarget = extractRawRedirectTarget(location);
  if (!rawTarget) {
    return undefined;
  }

  const sanitized = sanitizeInternalRedirect(rawTarget, "");
  return sanitized ? { from: sanitized } : undefined;
};
