import nodemailer, { type Transporter } from "nodemailer";
import { isValidHttpUrl } from "../utils/validators.js";

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface PasswordResetEmailParams {
  to: string;
  fullName: string;
  resetUrl: string;
  expiresInMinutes: number;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

const HEADER_INJECTION_REGEX = /[\r\n\0]/;

export const escapeHtml = (value: string): string => {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
};

const parseSmtpSecure = (rawValue: string | undefined, port: number): boolean => {
  const normalized = rawValue?.trim().toLowerCase();
  if (!normalized) {
    return port === 465;
  }

  if (normalized === "true") {
    return true;
  }

  if (normalized === "false") {
    return false;
  }

  throw new Error("SMTP_SECURE must be either 'true' or 'false'");
};

const getValidatedSmtpConfig = (): SmtpConfig => {
  const host = process.env.SMTP_HOST?.trim();
  const rawPort = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const rawFrom = process.env.SMTP_FROM?.trim();

  const missingVars: string[] = [];
  if (!host) missingVars.push("SMTP_HOST");
  if (!rawPort) missingVars.push("SMTP_PORT");
  if (!user) missingVars.push("SMTP_USER");
  if (!pass || pass.trim().length === 0) missingVars.push("SMTP_PASS");

  if (missingVars.length > 0) {
    throw new Error(
      `Email service is not configured. Missing environment variables: ${missingVars.join(", ")}`
    );
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port number (1-65535)");
  }

  const secure = parseSmtpSecure(process.env.SMTP_SECURE, port);
  const from = rawFrom || user!;

  return {
    host: host!,
    port,
    secure,
    user: user!,
    pass: pass!,
    from,
  };
};

const createSmtpTransporter = (config: SmtpConfig): Transporter => {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
};

/**
 * Validates and normalizes FRONTEND_URL from environment variables.
 */
export const getFrontendUrl = (): string => {
  const rawUrl = process.env.FRONTEND_URL?.trim();

  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    throw new Error(
      "FRONTEND_URL environment variable must be a valid HTTP or HTTPS URL"
    );
  }

  return rawUrl.replace(/\/+$/, "");
};

/**
 * Sends an email using configured SMTP settings.
 * Validates SMTP configuration lazily so missing optional config never blocks app startup.
 */
export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  if (
    HEADER_INJECTION_REGEX.test(options.to) ||
    HEADER_INJECTION_REGEX.test(options.subject)
  ) {
    throw new Error("Invalid newline or null characters in email headers");
  }

  const config = getValidatedSmtpConfig();
  const transporter = createSmtpTransporter(config);

  try {
    await transporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  } catch {
    throw new Error("Unable to deliver email via configured SMTP provider");
  }
};

/**
 * Sends a password reset email containing both HTML and plain-text alternatives.
 */
export const sendPasswordResetEmail = async ({
  to,
  fullName,
  resetUrl,
  expiresInMinutes,
}: PasswordResetEmailParams): Promise<void> => {
  const safeName = escapeHtml(fullName);
  const safeResetUrl = escapeHtml(resetUrl);

  const subject = "Reset your RealEstate Platform password";

  const text = [
    `Hello ${fullName},`,
    "",
    "We received a request to reset the password for your RealEstate Platform account.",
    `Use the link below within ${expiresInMinutes} minutes to set a new password:`,
    "",
    resetUrl,
    "",
    "If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.",
    "",
    "RealEstate Platform Security Team",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="background-color:#0f172a;padding:24px 32px;">
                <h1 style="margin:0;font-size:20px;line-height:28px;color:#ffffff;">RealEstate Platform</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="margin:0 0 16px;font-size:18px;line-height:26px;color:#111827;">Password Reset Request</h2>
                <p style="margin:0 0 16px;font-size:15px;line-height:24px;">Hello ${safeName},</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:24px;">
                  We received a request to reset your password. Click the button below to choose a new password.
                  This link will expire in <strong>${expiresInMinutes} minutes</strong> and can only be used once.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                  <tr>
                    <td style="border-radius:6px;background-color:#2563eb;">
                      <a href="${safeResetUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;font-size:13px;line-height:20px;color:#4b5563;">
                  If the button does not work, copy and paste this URL into your browser:
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:20px;word-break:break-all;color:#2563eb;">
                  ${safeResetUrl}
                </p>
                <p style="margin:0;font-size:13px;line-height:20px;color:#6b7280;">
                  If you did not request a password reset, no further action is required and your password remains unchanged.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  await sendEmail({
    to,
    subject,
    text,
    html,
  });
};
