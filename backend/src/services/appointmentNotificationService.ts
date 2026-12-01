import type { AppointmentStatus } from "../models/Appointment.js";
import { Property } from "../models/Property.js";
import {
  escapeHtml,
  getFrontendUrl,
  sendEmail,
  type SendEmailOptions,
} from "./emailService.js";

const DEFAULT_APPOINTMENT_TIMEZONE = "Asia/Kolkata";

type NotificationEvent =
  | "appointment_requested"
  | "appointment_confirmed"
  | "appointment_cancelled"
  | "appointment_rescheduled"
  | "appointment_completed";

export interface AppointmentNotificationInput {
  appointmentId: string;
  propertyId: string;
  visitorName: string;
  visitorEmail: string;
  appointmentDate: Date;
  message?: string;
}

export interface AppointmentCancelledNotificationInput
  extends AppointmentNotificationInput {
  cancellationReason: string;
}

export interface AppointmentRescheduledNotificationInput
  extends AppointmentNotificationInput {
  previousAppointmentDate: Date;
}

interface PropertyNotificationContext {
  title: string;
  locationText: string;
  ownerEmail?: string;
  ownerName?: string;
}

interface EmailDetailRow {
  label: string;
  value: string;
}

interface EmailTemplateContent {
  subject: string;
  heading: string;
  statusLabel: string;
  statusColor: string;
  greeting: string;
  intro: string;
  details: EmailDetailRow[];
  note?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

const STATUS_BADGE_COLORS: Record<AppointmentStatus, string> = {
  pending: "#b45309",
  confirmed: "#15803d",
  cancelled: "#b91c1c",
  completed: "#1d4ed8",
};

const isAppointmentNotificationsEnabled = (): boolean => {
  const raw = process.env.APPOINTMENT_EMAIL_NOTIFICATIONS_ENABLED?.trim();
  if (!raw) {
    return true;
  }

  return raw.toLowerCase() !== "false";
};

const resolveNotificationTimeZone = (): string => {
  const configured = process.env.APPOINTMENT_EMAIL_TIMEZONE?.trim();
  if (!configured) {
    return DEFAULT_APPOINTMENT_TIMEZONE;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: configured });
    return configured;
  } catch {
    console.warn(
      "[AppointmentNotification] Invalid APPOINTMENT_EMAIL_TIMEZONE configured; falling back to Asia/Kolkata"
    );
    return DEFAULT_APPOINTMENT_TIMEZONE;
  }
};

/**
 * Formats a UTC Date for email display in the configured IANA timezone
 * without mutating the stored Date value.
 */
const formatAppointmentDateTime = (date: Date, timeZone: string): string => {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(date);

  return `${formatted} (${timeZone})`;
};

const sanitizeHeaderText = (value: string): string => {
  return value.replace(/[\r\n\0]+/g, " ").trim();
};

const tryGetOwnerDashboardUrl = (): string | undefined => {
  try {
    return `${getFrontendUrl()}/dashboard`;
  } catch {
    return undefined;
  }
};

const resolvePropertyNotificationContext = async (
  propertyId: string
): Promise<PropertyNotificationContext | null> => {
  const property = await Property.findById(propertyId)
    .select("title location owner")
    .populate<{ owner: { email?: string; fullName?: string } | null }>(
      "owner",
      "email fullName"
    )
    .lean();

  if (!property) {
    return null;
  }

  const locationParts = [
    property.location?.address,
    property.location?.city,
    property.location?.state,
    property.location?.postalCode,
  ].filter((part): part is string => typeof part === "string" && part.trim().length > 0);

  const ownerEmail =
    typeof property.owner?.email === "string"
      ? property.owner.email.trim().toLowerCase()
      : undefined;
  const ownerName =
    typeof property.owner?.fullName === "string"
      ? property.owner.fullName.trim()
      : undefined;

  return {
    title: property.title,
    locationText: locationParts.join(", "),
    ownerEmail,
    ownerName,
  };
};

const buildEmailContent = (
  content: EmailTemplateContent
): Omit<SendEmailOptions, "to"> => {
  const subject = sanitizeHeaderText(content.subject);
  const safeSubject = escapeHtml(subject);
  const safeHeading = escapeHtml(content.heading);
  const safeStatusLabel = escapeHtml(content.statusLabel);
  const safeGreeting = escapeHtml(content.greeting);
  const safeIntro = escapeHtml(content.intro);

  const textLines: string[] = [
    content.greeting,
    "",
    content.intro,
    "",
    `Status: ${content.statusLabel}`,
    ...content.details.map((detail) => `${detail.label}: ${detail.value}`),
  ];

  if (content.note) {
    textLines.push("", content.note);
  }

  if (content.ctaLabel && content.ctaUrl) {
    textLines.push("", `${content.ctaLabel}: ${content.ctaUrl}`);
  }

  textLines.push(
    "",
    "This is an automated notification from RealEstate Platform."
  );

  const detailRowsHtml = content.details
    .map(
      (detail) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;font-weight:bold;color:#374151;width:38%;vertical-align:top;">
          ${escapeHtml(detail.label)}
        </td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;vertical-align:top;word-break:break-word;">
          ${escapeHtml(detail.value)}
        </td>
      </tr>`
    )
    .join("");

  const noteHtml = content.note
    ? `<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#374151;">${escapeHtml(content.note)}</p>`
    : "";

  const ctaHtml =
    content.ctaLabel && content.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 0;">
          <tr>
            <td style="border-radius:6px;background-color:#2563eb;">
              <a href="${escapeHtml(content.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;">
                ${escapeHtml(content.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="background-color:#0f172a;padding:22px 28px;">
                <h1 style="margin:0;font-size:20px;line-height:28px;color:#ffffff;">RealEstate Platform</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 12px;">
                  <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${content.statusColor};color:#ffffff;font-size:12px;font-weight:bold;letter-spacing:0.4px;text-transform:uppercase;">
                    ${safeStatusLabel}
                  </span>
                </p>
                <h2 style="margin:0 0 16px;font-size:18px;line-height:26px;color:#111827;">${safeHeading}</h2>
                <p style="margin:0 0 12px;font-size:15px;line-height:22px;">${safeGreeting}</p>
                <p style="margin:0 0 20px;font-size:15px;line-height:22px;color:#374151;">${safeIntro}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e5e7eb;border-radius:6px;border-collapse:collapse;background-color:#f9fafb;">
                  ${detailRowsHtml}
                </table>
                ${noteHtml}
                ${ctaHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb;padding:16px 28px;border-top:1px solid #e5e7eb;">
                <p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">
                  RealEstate Platform &bull; Automated Appointment Notification. Please do not reply directly to this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject,
    text: textLines.join("\n"),
    html,
  };
};

const dispatchIsolatedEmails = async (
  event: NotificationEvent,
  appointmentId: string,
  messages: SendEmailOptions[]
): Promise<void> => {
  const seenRecipients = new Set<string>();
  const uniqueMessages: SendEmailOptions[] = [];

  for (const msg of messages) {
    const normalizedRecipient = msg.to.trim().toLowerCase();
    if (!normalizedRecipient || seenRecipients.has(normalizedRecipient)) {
      continue;
    }
    seenRecipients.add(normalizedRecipient);
    uniqueMessages.push({ ...msg, to: normalizedRecipient });
  }

  if (uniqueMessages.length === 0) {
    return;
  }

  const results = await Promise.allSettled(
    uniqueMessages.map((msg) => sendEmail(msg))
  );

  for (const result of results) {
    if (result.status === "rejected") {
      // Log only generic operational context; never expose email contents, credentials, or PII.
      console.error(
        `[AppointmentNotification] Failed to deliver '${event}' notification for appointment ${appointmentId}`
      );
    }
  }
};

const runNotificationSafely = async (
  event: NotificationEvent,
  appointmentId: string,
  handler: () => Promise<void>
): Promise<void> => {
  if (!isAppointmentNotificationsEnabled()) {
    return;
  }

  try {
    await handler();
  } catch {
    console.error(
      `[AppointmentNotification] Notification pipeline error for '${event}' on appointment ${appointmentId}`
    );
  }
};

/**
 * Sends booking acknowledgment to the visitor and an incoming notification to the property owner.
 */
export const notifyAppointmentRequested = async (
  input: AppointmentNotificationInput
): Promise<void> => {
  await runNotificationSafely(
    "appointment_requested",
    input.appointmentId,
    async () => {
      const context = await resolvePropertyNotificationContext(input.propertyId);
      if (!context) {
        return;
      }

      const timeZone = resolveNotificationTimeZone();
      const formattedDate = formatAppointmentDateTime(
        input.appointmentDate,
        timeZone
      );
      const messages: SendEmailOptions[] = [];

      messages.push({
        to: input.visitorEmail,
        ...buildEmailContent({
          subject: `Appointment Request Received - ${context.title}`,
          heading: "Appointment Request Received",
          statusLabel: "Pending",
          statusColor: STATUS_BADGE_COLORS.pending,
          greeting: `Hello ${input.visitorName},`,
          intro:
            "Thank you for requesting a property viewing. Your request has been recorded and is currently awaiting confirmation from the property owner.",
          details: [
            { label: "Reference ID", value: input.appointmentId },
            { label: "Property", value: context.title },
            { label: "Location", value: context.locationText },
            { label: "Requested Date & Time", value: formattedDate },
            { label: "Status", value: "Pending Confirmation" },
          ],
          note: "You will receive another email update once the property owner confirms or updates your appointment.",
        }),
      });

      if (context.ownerEmail) {
        const dashboardUrl = tryGetOwnerDashboardUrl();
        const ownerDetails: EmailDetailRow[] = [
          { label: "Reference ID", value: input.appointmentId },
          { label: "Property", value: context.title },
          { label: "Location", value: context.locationText },
          { label: "Visitor Name", value: input.visitorName },
          { label: "Requested Date & Time", value: formattedDate },
        ];

        if (input.message) {
          ownerDetails.push({ label: "Visitor Message", value: input.message });
        }

        messages.push({
          to: context.ownerEmail,
          ...buildEmailContent({
            subject: `New Viewing Request - ${context.title}`,
            heading: "New Appointment Request",
            statusLabel: "Pending",
            statusColor: STATUS_BADGE_COLORS.pending,
            greeting: `Hello ${context.ownerName || "Property Owner"},`,
            intro:
              "You have received a new viewing request for your property. Please review and confirm or cancel the request from your dashboard.",
            details: ownerDetails,
            ...(dashboardUrl
              ? {
                  ctaLabel: "Open Owner Dashboard",
                  ctaUrl: dashboardUrl,
                }
              : {}),
          }),
        });
      }

      await dispatchIsolatedEmails(
        "appointment_requested",
        input.appointmentId,
        messages
      );
    }
  );
};

/**
 * Sends a confirmation email with viewing instructions to the visitor.
 */
export const notifyAppointmentConfirmed = async (
  input: AppointmentNotificationInput
): Promise<void> => {
  await runNotificationSafely(
    "appointment_confirmed",
    input.appointmentId,
    async () => {
      const context = await resolvePropertyNotificationContext(input.propertyId);
      if (!context) {
        return;
      }

      const timeZone = resolveNotificationTimeZone();
      const formattedDate = formatAppointmentDateTime(
        input.appointmentDate,
        timeZone
      );

      await dispatchIsolatedEmails(
        "appointment_confirmed",
        input.appointmentId,
        [
          {
            to: input.visitorEmail,
            ...buildEmailContent({
              subject: `Appointment Confirmed - ${context.title}`,
              heading: "Your Property Viewing Is Confirmed",
              statusLabel: "Confirmed",
              statusColor: STATUS_BADGE_COLORS.confirmed,
              greeting: `Hello ${input.visitorName},`,
              intro:
                "Good news! Your property viewing appointment has been confirmed by the property owner.",
              details: [
                { label: "Reference ID", value: input.appointmentId },
                { label: "Property", value: context.title },
                { label: "Location", value: context.locationText },
                { label: "Confirmed Date & Time", value: formattedDate },
                { label: "Status", value: "Confirmed" },
              ],
              note: "Viewing instructions: Please arrive 10 minutes prior to your scheduled time and carry a valid photo ID. If your plans change, please sign in to reschedule or cancel your appointment in advance.",
            }),
          },
        ]
      );
    }
  );
};

/**
 * Notifies both the visitor and property owner when an appointment is cancelled.
 */
export const notifyAppointmentCancelled = async (
  input: AppointmentCancelledNotificationInput
): Promise<void> => {
  await runNotificationSafely(
    "appointment_cancelled",
    input.appointmentId,
    async () => {
      const context = await resolvePropertyNotificationContext(input.propertyId);
      if (!context) {
        return;
      }

      const timeZone = resolveNotificationTimeZone();
      const formattedDate = formatAppointmentDateTime(
        input.appointmentDate,
        timeZone
      );
      const messages: SendEmailOptions[] = [];

      messages.push({
        to: input.visitorEmail,
        ...buildEmailContent({
          subject: `Appointment Cancelled - ${context.title}`,
          heading: "Appointment Cancelled",
          statusLabel: "Cancelled",
          statusColor: STATUS_BADGE_COLORS.cancelled,
          greeting: `Hello ${input.visitorName},`,
          intro: "Your scheduled property viewing appointment has been cancelled.",
          details: [
            { label: "Reference ID", value: input.appointmentId },
            { label: "Property", value: context.title },
            { label: "Location", value: context.locationText },
            { label: "Original Date & Time", value: formattedDate },
            { label: "Status", value: "Cancelled" },
            { label: "Cancellation Reason", value: input.cancellationReason },
          ],
          note: "You are welcome to submit a new viewing request for another available time slot on RealEstate Platform.",
        }),
      });

      if (context.ownerEmail) {
        const dashboardUrl = tryGetOwnerDashboardUrl();
        messages.push({
          to: context.ownerEmail,
          ...buildEmailContent({
            subject: `Appointment Cancelled - ${context.title}`,
            heading: "Appointment Cancelled",
            statusLabel: "Cancelled",
            statusColor: STATUS_BADGE_COLORS.cancelled,
            greeting: `Hello ${context.ownerName || "Property Owner"},`,
            intro:
              "An appointment for your property has been cancelled.",
            details: [
              { label: "Reference ID", value: input.appointmentId },
              { label: "Property", value: context.title },
              { label: "Visitor Name", value: input.visitorName },
              { label: "Original Date & Time", value: formattedDate },
              { label: "Status", value: "Cancelled" },
              { label: "Cancellation Reason", value: input.cancellationReason },
            ],
            ...(dashboardUrl
              ? {
                  ctaLabel: "View Owner Dashboard",
                  ctaUrl: dashboardUrl,
                }
              : {}),
          }),
        });
      }

      await dispatchIsolatedEmails(
        "appointment_cancelled",
        input.appointmentId,
        messages
      );
    }
  );
};

/**
 * Notifies both the visitor and property owner when an appointment is rescheduled.
 */
export const notifyAppointmentRescheduled = async (
  input: AppointmentRescheduledNotificationInput
): Promise<void> => {
  await runNotificationSafely(
    "appointment_rescheduled",
    input.appointmentId,
    async () => {
      const context = await resolvePropertyNotificationContext(input.propertyId);
      if (!context) {
        return;
      }

      const timeZone = resolveNotificationTimeZone();
      const previousFormattedDate = formatAppointmentDateTime(
        input.previousAppointmentDate,
        timeZone
      );
      const newFormattedDate = formatAppointmentDateTime(
        input.appointmentDate,
        timeZone
      );
      const messages: SendEmailOptions[] = [];

      messages.push({
        to: input.visitorEmail,
        ...buildEmailContent({
          subject: `Appointment Rescheduled - ${context.title}`,
          heading: "Appointment Rescheduled",
          statusLabel: "Pending",
          statusColor: STATUS_BADGE_COLORS.pending,
          greeting: `Hello ${input.visitorName},`,
          intro:
            "Your property viewing appointment has been rescheduled. Because the appointment time changed, its status has returned to pending and requires confirmation again from the property owner.",
          details: [
            { label: "Reference ID", value: input.appointmentId },
            { label: "Property", value: context.title },
            { label: "Location", value: context.locationText },
            { label: "Previous Date & Time", value: previousFormattedDate },
            { label: "New Date & Time", value: newFormattedDate },
            { label: "Status", value: "Pending Confirmation" },
          ],
          note: "We will notify you once the property owner confirms the updated appointment time.",
        }),
      });

      if (context.ownerEmail) {
        const dashboardUrl = tryGetOwnerDashboardUrl();
        messages.push({
          to: context.ownerEmail,
          ...buildEmailContent({
            subject: `Appointment Rescheduled - ${context.title}`,
            heading: "Appointment Rescheduled (Confirmation Required)",
            statusLabel: "Pending",
            statusColor: STATUS_BADGE_COLORS.pending,
            greeting: `Hello ${context.ownerName || "Property Owner"},`,
            intro:
              "An appointment for your property has been rescheduled and has returned to pending status for re-confirmation.",
            details: [
              { label: "Reference ID", value: input.appointmentId },
              { label: "Property", value: context.title },
              { label: "Visitor Name", value: input.visitorName },
              { label: "Previous Date & Time", value: previousFormattedDate },
              { label: "New Date & Time", value: newFormattedDate },
              { label: "Status", value: "Pending Confirmation" },
            ],
            ...(dashboardUrl
              ? {
                  ctaLabel: "Review in Dashboard",
                  ctaUrl: dashboardUrl,
                }
              : {}),
          }),
        });
      }

      await dispatchIsolatedEmails(
        "appointment_rescheduled",
        input.appointmentId,
        messages
      );
    }
  );
};

/**
 * Sends a completion thank-you email to the visitor after a viewing is marked completed.
 */
export const notifyAppointmentCompleted = async (
  input: AppointmentNotificationInput
): Promise<void> => {
  await runNotificationSafely(
    "appointment_completed",
    input.appointmentId,
    async () => {
      const context = await resolvePropertyNotificationContext(input.propertyId);
      if (!context) {
        return;
      }

      const timeZone = resolveNotificationTimeZone();
      const formattedDate = formatAppointmentDateTime(
        input.appointmentDate,
        timeZone
      );

      await dispatchIsolatedEmails(
        "appointment_completed",
        input.appointmentId,
        [
          {
            to: input.visitorEmail,
            ...buildEmailContent({
              subject: `Viewing Completed - ${context.title}`,
              heading: "Thank You for Visiting",
              statusLabel: "Completed",
              statusColor: STATUS_BADGE_COLORS.completed,
              greeting: `Hello ${input.visitorName},`,
              intro:
                "Thank you for attending your scheduled property viewing. Your appointment has been marked as completed.",
              details: [
                { label: "Reference ID", value: input.appointmentId },
                { label: "Property", value: context.title },
                { label: "Location", value: context.locationText },
                { label: "Appointment Date & Time", value: formattedDate },
                { label: "Status", value: "Completed" },
              ],
              note: "We appreciate your interest and hope you enjoyed exploring the property on RealEstate Platform.",
            }),
          },
        ]
      );
    }
  );
};
