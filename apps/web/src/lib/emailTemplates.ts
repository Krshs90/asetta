/**
 * Outgoing email: one shared layout plus one builder per email. A builder returns the subject,
 * HTML and plain-text parts together, so the dev preview route renders exactly what is sent.
 *
 * Mail clients are not browsers. Layout is tables, and the light theme is inline styles because
 * some clients strip <style>; the <style> block only adds the dark theme for clients that honor
 * prefers-color-scheme (Apple Mail). Colors are the platform's theme tokens (standards.md).
 * Every user value is escaped before it reaches the HTML.
 */

import { escapeHtml } from "../utils/escapeHtml";

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface ReminderDetails {
  assessmentTitle: string;
  courseName: string;
  /** The stored due date (YYYY-MM-DD) and padded time (HH:MM), shown as the student entered them. */
  dueDate: string;
  dueTime: string;
  /**
   * Calendar days from the student's local today to the due date, counted by the cron in their
   * time zone (lib/reminderSchedule.ts), so the wording agrees with the date shown.
   */
  daysUntilDue: number;
}

const DEFAULT_APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://asetta.me";

// --card, --secondary/50 on card (the assessment-row tone), --foreground, --muted-foreground,
// --primary, --primary-foreground
const LIGHT = {
  surface: "#FFFFFF",
  panel: "#F8F8F7",
  text: "#1A1A1A",
  muted: "#5F5F5B",
  primary: "#BB5B01",
  onPrimary: "#FFFFFF",
};
const DARK = {
  surface: "#1C1C1C",
  panel: "#222222",
  text: "#F4F4F3",
  muted: "#A8A8A5",
  primary: "#F69815",
  onPrimary: "#171717",
};

// Manrope loads where the client allows web fonts (Apple Mail, iOS Mail); Gmail and Outlook never
// load them and fall back to the system stack.
const FONT_LINK = "https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700&display=swap";
const FONT =
  "Manrope, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// Email's own sizes: heading, assessment name, body, footer (standards.md, "Email").
const HEADING = `margin:0;font-family:${FONT};font-size:20px;line-height:28px;font-weight:600;letter-spacing:-0.5px;color:${LIGHT.text};`;
const TITLE = `font-family:${FONT};font-size:16px;line-height:24px;font-weight:600;color:${LIGHT.text};`;
const BODY = `font-family:${FONT};font-size:14px;line-height:22px;color:${LIGHT.text};`;
const BODY_MUTED = `font-family:${FONT};font-size:14px;line-height:22px;color:${LIGHT.muted};`;
const CAPTION = `margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${LIGHT.muted};`;

/** Collapses whitespace so stored text can't break a subject line or the layout. */
const oneLine = (value: string): string => value.replace(/\s+/g, " ").trim();

/**
 * "today", "tomorrow" or "in N days": the subject and the heading say it the same way. Reminders
 * for different days share an email only when a late one catches up.
 */
function dueInWords(first: number, last: number): string {
  if (first !== last) return last <= 1 ? "today and tomorrow" : `in the next ${last} days`;
  if (last <= 0) return "today";
  if (last === 1) return "tomorrow";
  return `in ${last} days`;
}

/** "A", "A and B", "A, B and C", then "A, B, C and N more". */
function firstFew(names: string[]): string {
  const more = names.length - 3;
  const parts = more > 0 ? [...names.slice(0, 3), `${more} more`] : names;
  return parts.length === 1
    ? parts[0]
    : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * "Thursday, October 15 at 11:59 PM": the stored date and time, built and formatted in UTC so no
 * zone (the server's included) can shift them.
 */
function formatDue(dueDate: string, dueTime: string): string {
  const [year, month, day] = dueDate.split("-").map(Number);
  const [hours, minutes] = dueTime.split(":").map(Number);
  const wallClock = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  const date = wallClock.toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  // ICU puts a narrow no-break space before AM/PM, which some mail clients render as a box.
  const time = wallClock
    .toLocaleTimeString("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit" })
    .replace(/ /g, " ");
  return `${date} at ${time}`;
}

/**
 * The app's `Logo`: the amber mark beside a live-text wordmark. The app's font-extrabold renders
 * at 700, the heaviest Manrope weight it loads, so 700 here matches it (and falls back to Bold).
 */
function logo(appUrl: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:12px;vertical-align:middle;"><img src="${escapeHtml(appUrl)}/images/email-logo.png" width="28" height="28" alt="" style="display:block;border:0;"></td>
<td class="fg" style="vertical-align:middle;font-family:${FONT};font-size:20px;line-height:28px;font-weight:700;letter-spacing:-0.5px;color:${LIGHT.text};">Asetta</td>
</tr></table>`;
}

/** The platform's primary button at its `sm` size: 36px tall, text-sm font-medium, rounded-lg. */
function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="button" bgcolor="${LIGHT.primary}" style="border-radius:8px;background-color:${LIGHT.primary};"><a href="${escapeHtml(href)}" style="display:inline-block;padding:8px 14px;font-family:${FONT};font-size:14px;line-height:20px;font-weight:500;color:${LIGHT.onPrimary};text-decoration:none;border-radius:8px;">${label}</a></td>
</tr></table>`;
}

function footerLink(label: string, href: string): string {
  return `<a href="${escapeHtml(href)}" class="muted" style="color:${LIGHT.muted};text-decoration:underline;">${label}</a>`;
}

interface Layout {
  appUrl: string;
  title: string;
  /** The inbox preview line. Plain text. */
  preheader: string;
  /** Table rows for the main column. Already escaped. */
  content: string;
  /** The footer caption. Already escaped. */
  footer: string;
}

function renderLayout({ appUrl, title, preheader, content, footer }: Layout): string {
  // Filler after the preheader keeps clients from pulling body text into the inbox preview.
  const previewFiller = "&#847;&zwnj;&nbsp;".repeat(40);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<title>${escapeHtml(title)}</title>
<!--[if !mso]><!--><link href="${FONT_LINK}" rel="stylesheet"><!--<![endif]-->
<!--[if mso]><style>* { font-family: Arial, sans-serif !important; }</style><![endif]-->
<style>
:root { color-scheme: light dark; supported-color-schemes: light dark; }
a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }
@media (prefers-color-scheme: dark) {
  .surface { background-color: ${DARK.surface} !important; }
  .panel { background-color: ${DARK.panel} !important; }
  .fg { color: ${DARK.text} !important; }
  .muted { color: ${DARK.muted} !important; }
  .button { background-color: ${DARK.primary} !important; }
  .button a { color: ${DARK.onPrimary} !important; }
}
</style>
</head>
<body class="surface" style="margin:0;padding:0;background-color:${LIGHT.surface};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}${previewFiller}</div>
<table role="presentation" class="surface" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${LIGHT.surface};">
<tr><td align="center" style="padding:40px 24px;">
<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td style="padding-bottom:32px;">${logo(appUrl)}</td></tr>
${content}
<tr><td style="padding-top:40px;"><p class="muted" style="${CAPTION}">${footer}</p></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

/** One email for all of a student's `reminders` (at least one), listed in the order given. */
export function reminderEmail(
  reminders: ReminderDetails[],
  appUrl = DEFAULT_APP_URL,
): EmailContent {
  const items = reminders.map((reminder) => ({
    title: oneLine(reminder.assessmentTitle),
    course: oneLine(reminder.courseName),
    due: formatDue(reminder.dueDate, reminder.dueTime),
  }));
  const days = reminders.map((reminder) => reminder.daysUntilDue);
  const dueIn = dueInWords(Math.min(...days), Math.max(...days));
  const heading = `Due ${dueIn}`;
  const [{ title, course, due }] = items;
  const only = items.length === 1;
  const subject = only
    ? `${title}${course ? ` for ${course}` : ""} is due ${dueIn}`
    : `${items.length} assessments are due ${dueIn}`;
  const dashboardUrl = `${appUrl}/dashboard`;
  // Straight to the reminders group
  const settingsUrl = `${appUrl}/settings#reminders`;
  const footerText = "You're getting this because email reminders are on for your Asetta account.";

  const content = `<tr><td style="padding-bottom:16px;"><h1 class="fg" style="${HEADING}">${heading}</h1></td></tr>
<tr><td class="panel" style="padding:20px;border-radius:16px;background-color:${LIGHT.panel};">
${items
  .map(
    (
      item,
      index,
    ) => `<p class="fg" style="margin:${index === 0 ? "0" : "20px 0 0 0"};${TITLE}">${escapeHtml(item.title)}</p>
${item.course ? `<p class="muted" style="margin:0;${BODY_MUTED}">${escapeHtml(item.course)}</p>\n` : ""}<p class="fg" style="margin:8px 0 0 0;${BODY}">${escapeHtml(item.due)}</p>`,
  )
  .join("\n")}
</td></tr>
<tr><td style="padding-top:24px;">${button("Open Asetta", dashboardUrl)}</td></tr>`;

  const html = renderLayout({
    appUrl,
    title: subject,
    preheader: only ? `Due ${due}.` : `${firstFew(items.map((item) => item.title))}.`,
    content,
    footer: `${escapeHtml(footerText)}<br>${footerLink("Manage reminders in Settings", settingsUrl)}`,
  });

  const text = [
    heading,
    ...items.map((item) => [item.title, item.course, item.due].filter(Boolean).join("\n")),
    `Open Asetta: ${dashboardUrl}`,
    `${footerText}\nManage reminders in Settings: ${settingsUrl}`,
  ].join("\n\n");

  return { subject, html, text };
}

/** Pass `name` only for a verified address; without it the email greets "Hi there". */
export function welcomeEmail(name?: string, appUrl = DEFAULT_APP_URL): EmailContent {
  const cleanName = name ? oneLine(name) : "";
  const heading = "Welcome to Asetta";
  const subject = cleanName ? `Welcome to Asetta, ${cleanName}` : heading;
  const greeting = `Hi ${cleanName || "there"},`;
  const paragraphs = [
    "Your account is ready. Asetta keeps your assessments, due dates and grades in one place, for every course.",
    "To get started, upload a course outline and Asetta will add its assessments and due dates for you.",
  ];
  const dashboardUrl = `${appUrl}/dashboard`;
  const footer = "You're getting this email because you created an Asetta account.";

  const content = `<tr><td style="padding-bottom:16px;"><h1 class="fg" style="${HEADING}">${heading}</h1></td></tr>
<tr><td>
<p class="fg" style="margin:0;${BODY}">${escapeHtml(greeting)}</p>
${paragraphs.map((line) => `<p class="fg" style="margin:16px 0 0 0;${BODY}">${line}</p>`).join("\n")}
</td></tr>
<tr><td style="padding-top:24px;">${button("Open Asetta", dashboardUrl)}</td></tr>`;

  const html = renderLayout({
    appUrl,
    title: subject,
    preheader: "Your account is ready.",
    content,
    footer: escapeHtml(footer),
  });

  const text = [heading, greeting, ...paragraphs, `Open Asetta: ${dashboardUrl}`, footer].join(
    "\n\n",
  );

  return { subject, html, text };
}

/**
 * The confirm link for a notification address. It goes to an address the student typed,
 * which may not be theirs, so it carries no text they chose: only the link.
 */
export function confirmAddressEmail(confirmUrl: string, appUrl = DEFAULT_APP_URL): EmailContent {
  const heading = "Confirm your email";
  const subject = "Confirm your email for Asetta reminders";
  const request =
    "Someone asked Asetta to send assessment reminders to this address. If that was you, confirm it below.";
  const expiry = "The link works for 24 hours.";
  const footer =
    "If you didn't ask for this, you can ignore this email. Asetta won't send reminders here unless the address is confirmed.";

  const content = `<tr><td style="padding-bottom:16px;"><h1 class="fg" style="${HEADING}">${heading}</h1></td></tr>
<tr><td>
<p class="fg" style="margin:0;${BODY}">${request}</p>
<p class="fg" style="margin:16px 0 0 0;${BODY}">${expiry}</p>
</td></tr>
<tr><td style="padding-top:24px;">${button("Confirm email", confirmUrl)}</td></tr>`;

  const html = renderLayout({
    appUrl,
    title: subject,
    preheader: "Confirm this address to get your Asetta reminders here.",
    content,
    footer: escapeHtml(footer),
  });

  const text = [heading, request, expiry, `Confirm email: ${confirmUrl}`, footer].join("\n\n");

  return { subject, html, text };
}
