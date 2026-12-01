/**
 * Validates that a post-auth redirect target is a safe internal application path,
 * blocking open-redirect payloads such as protocol-relative URLs or external origins.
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

  return trimmed;
};
