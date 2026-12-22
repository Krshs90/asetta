import nodemailer, { type Transporter } from "nodemailer";
import { devError, devLog } from "../utils/devLog";
import { confirmAddressEmail, reminderEmail, welcomeEmail } from "./emailTemplates";
import type { EmailContent, ReminderDetails } from "./emailTemplates";

/** The most Gmail connections one reminder cron run opens; each sends its emails in turn. */
const REMINDER_CONNECTIONS = 3;

const gmailAuth = () => ({
  user: process.env.EMAIL_USER,
  pass: process.env.EMAIL_APP_PASSWORD,
});

// Create a transporter using Gmail, for the routes that send one email per request
const transporter = nodemailer.createTransport({ service: "gmail", auth: gmailAuth() });

/** On the emulators an email is printed, so its links can be followed and nothing leaves the machine. */
const printsEmails = () =>
  process.env.NODE_ENV === "development" && Boolean(process.env.FIRESTORE_EMULATOR_HOST);

const missingGmailSetting = () =>
  ["EMAIL_USER", "EMAIL_APP_PASSWORD"].find((name) => !process.env[name]);

async function deliver(
  transport: Transporter,
  to: string,
  { subject, html, text }: EmailContent,
  verify?: () => Promise<unknown>,
) {
  if (printsEmails()) {
    devLog(`\nEmail to ${to}: ${subject}\n\n${text}\n`);
    return;
  }
  const missing = missingGmailSetting();
  if (missing) throw new Error(`${missing} environment variable is not set`);

  try {
    await verify?.();
    await transport.sendMail({
      from: `"Asetta" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    const { message, code } = error as { message?: string; code?: string };
    devError("Email sending failed:", { error: message || String(error), code });
    throw error;
  }
}

const deliverOne = (to: string, content: EmailContent) =>
  deliver(transporter, to, content, () => transporter.verify());

/** `name` only for a verified address; see the welcome-email route. */
export async function sendWelcomeEmail(to: string, name?: string) {
  await deliverOne(to, welcomeEmail(name));
}

/** The confirm link for a notification address the student chose. */
export async function sendConfirmAddressEmail(to: string, confirmUrl: string) {
  await deliverOne(to, confirmAddressEmail(confirmUrl));
}

/** Sends one reminder cron run's emails. */
export interface ReminderMailer {
  /**
   * Whether the Gmail login works, checked once per run, on the first call. Ask before claiming a
   * reminder: a broken login must not use up its tries.
   */
  canSend(): Promise<boolean>;
  /** One email for all of a student's `reminders` (at least one). */
  send(to: string, reminders: ReminderDetails[]): Promise<void>;
  /** Closes the Gmail connections once the run has nothing left to send. */
  close(): void;
}

/** The mailer for one cron run: its emails share one login check and a few pooled connections. */
export function createReminderMailer(): ReminderMailer {
  const pool = nodemailer.createTransport({
    service: "gmail",
    pool: true,
    maxConnections: REMINDER_CONNECTIONS,
    auth: gmailAuth(),
  });
  const checkLogin = async () => {
    if (printsEmails()) return true;
    const missing = missingGmailSetting();
    if (missing) {
      console.error(`Reminder cron: ${missing} is not set, so reminders are held`);
      return false;
    }
    try {
      await pool.verify();
      return true;
    } catch (error) {
      const { code, responseCode } = (error ?? {}) as { code?: string; responseCode?: number };
      console.error("Reminder cron: email login failed, so reminders are held", {
        code,
        responseCode,
      });
      return false;
    }
  };
  let login: Promise<boolean> | undefined;
  return {
    canSend: () => (login ??= checkLogin()),
    send: (to, reminders) => deliver(pool, to, reminderEmail(reminders)),
    close: () => pool.close(),
  };
}
