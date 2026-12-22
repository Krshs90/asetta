import { getAdmin } from "./firebase-admin";
import { getAuth, type Auth } from "firebase-admin/auth";
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { createReminderMailer, type ReminderMailer } from "./email";
import {
  MAX_SEND_ATTEMPTS,
  STOP_AFTER_MS,
  USERS_AT_ONCE,
  claimDecision,
  cronRunId,
} from "./reminderCron";
import {
  dueReminders,
  nextReminderRun,
  reminderDueDates,
  reminderRecordId,
  resolveTimeZone,
  type DueReminder,
  type ReminderAssessment,
} from "./reminderSchedule";
import { mapWithConcurrency } from "../utils/async";
import { isValidEmail } from "../utils/validation";
import {
  cleanEmail,
  existingAddressToConfirm,
  notificationEmailStatus,
  reminderRecipient,
  sameAddress,
} from "../utils/notificationEmail";
import { devLog } from "../utils/devLog";

interface NotificationPreferences {
  emailNotifications: boolean;
  notificationDaysBefore: number;
  email: string;
  hasConsentedToNotifications: boolean;
  notifySubmittedAssessments: boolean;
}

/** One run's result: returned by the cron route and saved as `lastRun` in `cronRuns/{UTC date}`. */
export interface CronRunSummary {
  startedAt: Date;
  finishedAt: Date;
  durationMs: number;
  /** Users the day's sweep gave a first `nextReminderAt`; null when the sweep had already run. */
  scheduled: number | null;
  /** Users whose `nextReminderAt` had come. */
  users: number;
  /** Emails that went out: at most one per user, whatever number of assessments it lists. */
  sent: number;
  failed: number;
  /** Emails left for the next run because the email login failed; no try was counted. */
  held: number;
  userErrors: number;
  /** Whether the run ran out of time (`STOP_AFTER_MS`) with users still to go. */
  stoppedEarly: boolean;
  /** How many of `users` it didn't reach; the next run picks them up. */
  usersLeft: number;
  /** The message of the error that stopped the run, or null when none did. */
  error: string | null;
}

/**
 * One reminder run as of `now` (the route passes a simulated moment in development only). Only
 * users whose `nextReminderAt` has come are read, so calling it twice in a row sends nothing new.
 */
export async function checkAndSendNotifications(now: Date = new Date()): Promise<CronRunSummary> {
  const clockStart = Date.now();
  let db: Firestore | undefined;
  let scheduled: number | null = null;
  let users = 0;
  let sent = 0;
  let failed = 0;
  let held = 0;
  let userErrors = 0;
  let usersLeft = 0;

  const summarize = (runError: unknown): CronRunSummary => {
    const durationMs = Date.now() - clockStart;
    return {
      startedAt: now,
      finishedAt: new Date(now.getTime() + durationMs),
      durationMs,
      scheduled,
      users,
      sent,
      failed,
      held,
      userErrors,
      stoppedEarly: usersLeft > 0,
      usersLeft,
      error:
        runError === undefined
          ? null
          : runError instanceof Error
            ? runError.message
            : String(runError),
    };
  };

  const mailer = createReminderMailer();
  try {
    const app = await getAdmin();
    const firestore = getFirestore(app);
    db = firestore; // for the catch below
    const auth = getAuth(app);
    try {
      await confirmExistingAddresses(firestore, now);
    } catch (migrationError) {
      // The claim was released, so the next run tries again; reminders still go out meanwhile.
      console.error("Reminder cron: could not confirm existing addresses", migrationError);
    }
    try {
      scheduled = await scheduleUnscheduledUsers(firestore, now);
    } catch (sweepError) {
      // Users who already have a nextReminderAt still get their reminders; the next run retries.
      console.error("Reminder cron: could not schedule new users", sweepError);
    }

    const dueUsers = await firestore.collection("users").where("nextReminderAt", "<=", now).get();
    devLog(`Reminder cron: ${dueUsers.size} users due at ${now.toISOString()}`);

    // A few users at a time
    await mapWithConcurrency(dueUsers.docs, USERS_AT_ONCE, async (userDoc) => {
      users++;
      // Measured on the real clock, because `now` can be a simulated moment
      if (Date.now() - clockStart >= STOP_AFTER_MS) {
        usersLeft++;
        return;
      }
      try {
        const status = await processUser(firestore, auth, mailer, userDoc, now);
        if (status === "sent") sent++;
        if (status === "failed") failed++;
        if (status === "held") held++;
      } catch (userError) {
        // nextReminderAt wasn't advanced, so the next run tries this user again.
        console.error("Reminder cron: could not process a user", {
          uid: userDoc.id,
          error: userError,
        });
        userErrors++;
      }
    });

    const summary = summarize(undefined);
    devLog("Reminder cron: run finished", summary);
    await recordRun(firestore, summary);
    return summary;
  } catch (error) {
    // The route logs the error itself; record that the run stopped, if Firestore is reachable.
    if (db) await recordRun(db, summarize(error));
    throw error;
  } finally {
    mailer.close();
  }
}

// gRPC status ALREADY_EXISTS, which DocumentReference.create() throws when the doc is there.
const ALREADY_EXISTS = 6;

/**
 * Once ever: marks the address every user saved before confirm links existed as confirmed
 * (`verifiedEmail`), so the links move no one's reminders; only an address saved since needs
 * its link. The marker `migrations/d11-existing-addresses` (server-only) claims it, so
 * overlapping runs do it once; a failure releases the claim for the next run, and users already
 * confirmed are skipped.
 */
async function confirmExistingAddresses(db: Firestore, now: Date): Promise<void> {
  const marker = db.collection("migrations").doc("d11-existing-addresses");
  try {
    await marker.create({ startedAt: now });
  } catch (error) {
    if ((error as { code?: unknown }).code === ALREADY_EXISTS) return;
    throw error;
  }

  try {
    const users = await db.collection("users").select("email", "verifiedEmail").get();
    const toConfirm = users.docs.flatMap((doc) => {
      const address = existingAddressToConfirm(doc.get("email"), doc.get("verifiedEmail"));
      return address ? [{ ref: doc.ref, address }] : [];
    });
    for (let start = 0; start < toConfirm.length; start += 500) {
      const batch = db.batch();
      for (const { ref, address } of toConfirm.slice(start, start + 500)) {
        batch.update(ref, { verifiedEmail: address });
      }
      await batch.commit();
    }
    await marker.update({ finishedAt: new Date(), users: users.size, confirmed: toConfirm.length });
    devLog(`Reminder cron: confirmed ${toConfirm.length} existing addresses (D11)`);
  } catch (error) {
    await marker.delete().catch((deleteError: unknown) => {
      console.error("Reminder cron: could not release the D11 claim", deleteError);
    });
    throw error;
  }
}

/** The earliest Firestore timestamp: a range from it matches every Timestamp and nothing else. */
const EARLIEST_TIMESTAMP = new Timestamp(-62_135_596_800, 0);

/**
 * Once per UTC day, sets `nextReminderAt` to now for every user without one, so this run reads
 * them: users from before the field existed, then anyone whose sign-in didn't set it. A user is
 * only ever read through the `nextReminderAt` query, and Firestore can't query a missing field,
 * so two counts (one read per 1,000 users each) say first whether any user lacks a timestamp
 * there, and only then is every user doc read.
 */
async function scheduleUnscheduledUsers(db: Firestore, now: Date): Promise<number | null> {
  const runRef = db.collection("cronRuns").doc(cronRunId(now));
  if ((await runRef.get()).get("sweptAt")) return null;

  const users = db.collection("users");
  // One read-only transaction, so both counts see the same users
  const [all, scheduled] = await db.runTransaction(
    (transaction) =>
      Promise.all([
        transaction.get(users.count()),
        transaction.get(users.where("nextReminderAt", ">=", EARLIEST_TIMESTAMP).count()),
      ]),
    { readOnly: true },
  );
  let unscheduledCount = 0;
  if (all.data().count > scheduled.data().count) {
    const allUsers = await users.select("nextReminderAt").get();
    const unscheduled = allUsers.docs.filter(
      (doc) => !(doc.get("nextReminderAt") instanceof Timestamp),
    );
    for (let start = 0; start < unscheduled.length; start += 500) {
      const batch = db.batch();
      for (const doc of unscheduled.slice(start, start + 500)) {
        batch.update(doc.ref, { nextReminderAt: now });
      }
      await batch.commit();
    }
    unscheduledCount = unscheduled.length;
  }

  await runRef.set({ sweptAt: now }, { merge: true });
  return unscheduledCount;
}

/** What became of one user's reminder email; "skipped" when there was nothing to send. */
type EmailStatus = "sent" | "failed" | "held" | "skipped";

/** Sends one user's due reminders in one email, then moves their `nextReminderAt` on. */
async function processUser(
  db: Firestore,
  auth: Auth,
  mailer: ReminderMailer,
  userDoc: QueryDocumentSnapshot,
  now: Date,
): Promise<EmailStatus> {
  const userData = userDoc.data();
  const timeZone = resolveTimeZone(userData.timeZone);
  let outcome: { status: EmailStatus; retry: boolean } = { status: "skipped", retry: false };

  const preferences = activePreferences(userDoc.id, userData);
  if (preferences) {
    const { assessments, names } = await readAssessments(
      userDoc,
      reminderDueDates(timeZone, now, preferences.notificationDaysBefore),
    );
    outcome = await sendReminders(db, mailer, {
      uid: userDoc.id,
      getRecipient: () =>
        reminderAddress(auth, userDoc.id, preferences.email, userData.verifiedEmail),
      reminders: dueReminders({
        assessments,
        settings: {
          daysBefore: preferences.notificationDaysBefore,
          notifySubmitted: preferences.notifySubmittedAssessments,
        },
        timeZone,
        now,
      }),
      names,
      now,
    });
  }

  // A user with reminders off is still moved on, so they aren't read again until tomorrow.
  await userDoc.ref.update({ nextReminderAt: nextReminderRun(timeZone, now, outcome.retry) });
  return outcome.status;
}

/** The user's reminder settings, or null when they get no reminders. */
function activePreferences(uid: string, userData: unknown): NotificationPreferences | null {
  const validation = validateNotificationPreferences(userData);
  if (!validation.isValid) {
    devLog(`Reminder cron: invalid preferences for ${uid}`, validation.errors);
    return null;
  }
  const preferences = validation.sanitized!;
  if (
    !preferences.hasConsentedToNotifications ||
    !preferences.emailNotifications ||
    !preferences.email
  ) {
    return null;
  }
  return preferences;
}

/**
 * Where this user's reminders go: the chosen address once it is the account's own or
 * confirmed through the link, else the account's sign-in email. Null: nowhere to send.
 */
async function reminderAddress(
  auth: Auth,
  uid: string,
  email: string,
  verifiedEmail: unknown,
): Promise<string | null> {
  // A confirmed address needs no account email, so no Auth call stands between it and a send
  if (sameAddress(email, verifiedEmail)) {
    devLog(`Reminder cron: ${uid} chose the confirmed address`);
    return cleanEmail(email);
  }
  let accountEmail: string | null = null;
  try {
    accountEmail = (await auth.getUser(uid)).email ?? null;
  } catch (error) {
    // A user doc whose account is gone has no account email; anything else is retried next run
    if ((error as { code?: unknown }).code !== "auth/user-not-found") throw error;
  }
  const addresses = { email, verifiedEmail, accountEmail };
  const status = notificationEmailStatus(addresses);
  devLog(
    `Reminder cron: ${uid} chose ${status === "unconfirmed" ? "an unconfirmed" : `the ${status}`} address`,
  );
  return reminderRecipient(addresses);
}

interface AssessmentNames {
  assessmentTitle: string;
  courseName: string;
}

/**
 * The user's assessments due in `dueDates`, the range a reminder can come from now
 * (`reminderDueDates`), read from every semester at once with only the fields a reminder uses.
 * A stored date that isn't YYYY-MM-DD falls outside the range, and `dueReminders` would skip it
 * anyway.
 */
async function readAssessments(
  userDoc: QueryDocumentSnapshot,
  dueDates: { from: string; to: string },
) {
  const assessments: ReminderAssessment[] = [];
  const names = new Map<string, AssessmentNames>();
  const semesters = await userDoc.ref.collection("semesters").select().get();
  const snapshots = await Promise.all(
    semesters.docs.map((semester) =>
      semester.ref
        .collection("assessments")
        .where("dueDate", ">=", dueDates.from)
        .where("dueDate", "<=", dueDates.to)
        .select("dueDate", "dueTime", "status", "needsReview", "assignmentName", "courseName")
        .get(),
    ),
  );
  for (const snapshot of snapshots) {
    for (const doc of snapshot.docs) {
      const data = doc.data();
      assessments.push({
        id: doc.id,
        dueDate: data.dueDate,
        dueTime: data.dueTime,
        status: data.status,
        needsReview: data.needsReview,
      });
      names.set(doc.id, {
        assessmentTitle: String(data.assignmentName ?? ""),
        courseName: String(data.courseName ?? ""),
      });
    }
  }
  return { assessments, names };
}

const toDate = (value: unknown): Date | null =>
  value instanceof Timestamp ? value.toDate() : value instanceof Date ? value : null;

interface ReminderWithRecord {
  reminder: DueReminder;
  ref: DocumentReference;
}

/**
 * Which of these reminders this run may send now, by their records. `retry`: another one still
 * waits for its next try, or another run is busy with it.
 */
async function readClaims(
  source: { getAll(...refs: DocumentReference[]): Promise<DocumentSnapshot[]> },
  reminders: ReminderWithRecord[],
  now: Date,
) {
  const claims: (ReminderWithRecord & { attempt: number })[] = [];
  let retry = false;
  const snapshots = await source.getAll(...reminders.map(({ ref }) => ref));
  snapshots.forEach((snapshot, index) => {
    const decision = claimDecision(
      snapshot.exists
        ? {
            status: snapshot.get("status"),
            attempts: snapshot.get("attempts"),
            lastAttemptAt: toDate(snapshot.get("lastAttemptAt")),
          }
        : undefined,
      now,
    );
    if (decision.claim) claims.push({ ...reminders[index], attempt: decision.attempt });
    else if (decision.reason === "waiting" || decision.reason === "sending") retry = true;
  });
  return { claims, retry };
}

/**
 * Claims, sends and records one user's reminders: one email lists every one that hasn't gone
 * out, and each keeps its own record, so what was sent is never repeated. `retry` says whether
 * this user needs another look before tomorrow: a failed send with attempts left, a reminder
 * another run is busy with, or reminders held because the email login failed.
 */
export async function sendReminders(
  db: Firestore,
  mailer: ReminderMailer,
  {
    uid,
    getRecipient,
    reminders,
    names,
    now,
  }: {
    uid: string;
    /** Asked only when there is something to send. */
    getRecipient: () => Promise<string | null>;
    reminders: DueReminder[];
    /** By assessment ID. */
    names: Map<string, AssessmentNames>;
    now: Date;
  },
): Promise<{ status: EmailStatus; retry: boolean }> {
  if (reminders.length === 0) return { status: "skipped", retry: false };

  // A sent reminder stays due for the catch-up days; settle those with one read, no transaction.
  const notifications = db.collection("notifications");
  const unsent = await readClaims(
    db,
    reminders.map((reminder) => ({
      reminder,
      ref: notifications.doc(reminderRecordId(uid, reminder)),
    })),
    now,
  );
  if (unsent.claims.length === 0) return { status: "skipped", retry: unsent.retry };

  const recipient = await getRecipient();
  if (!recipient) {
    devLog(`Reminder cron: ${uid} has no address to send to, skipping`);
    return { status: "skipped", retry: false };
  }

  // Before the claim, which counts a try
  if (!(await mailer.canSend())) return { status: "held", retry: true };

  // Claim the reminders before sending: the transaction lets only one run move a record to
  // "sending", so overlapping runs (the schedule and a backstop) can't both send it.
  const claimed = await db.runTransaction(async (transaction) => {
    const current = await readClaims(transaction, unsent.claims, now);
    for (const { reminder, ref, attempt } of current.claims) {
      transaction.set(
        ref,
        {
          userId: uid,
          assessmentId: reminder.assessmentId,
          ...names.get(reminder.assessmentId)!,
          targetDay: reminder.targetDay,
          daysUntilDue: reminder.daysUntilDue,
          status: "sending",
          attempts: attempt,
          lastAttemptAt: now,
        },
        { merge: true },
      );
    }
    return current;
  });
  const { claims } = claimed;
  const retry = unsent.retry || claimed.retry;
  if (claims.length === 0) return { status: "skipped", retry };

  // In one batch, so the reminders of one email never end up with different outcomes
  const record = async (outcome: DocumentData) => {
    const batch = db.batch();
    for (const { ref } of claims) batch.update(ref, outcome);
    await batch.commit();
  };

  try {
    await mailer.send(
      recipient,
      claims.map(({ reminder }) => ({
        ...names.get(reminder.assessmentId)!,
        dueDate: reminder.dueDate,
        dueTime: reminder.dueTime,
        daysUntilDue: reminder.daysUntilDue,
      })),
    );
  } catch (emailError) {
    // Log the codes only: nodemailer's messages can contain the recipient address.
    // The full message goes into the records (a server-only collection).
    const { code, responseCode } = (emailError ?? {}) as { code?: string; responseCode?: number };
    console.error("Reminder cron: send failed", {
      uid,
      reminders: claims.map(({ reminder, attempt }) => ({
        assessmentId: reminder.assessmentId,
        attempt,
      })),
      code,
      responseCode,
    });
    await record({
      status: "failed",
      error: emailError instanceof Error ? emailError.message : String(emailError),
    });
    return {
      status: "failed",
      retry: retry || claims.some(({ attempt }) => attempt < MAX_SEND_ATTEMPTS),
    };
  }

  try {
    await record({ status: "sent", sentAt: now, error: FieldValue.delete() });
  } catch (recordError) {
    // The email went out; the claims stay "sending", and are only retried once their lease is up.
    console.error("Reminder cron: sent, but could not record it", {
      uid,
      assessmentIds: claims.map(({ reminder }) => reminder.assessmentId),
      error: recordError,
    });
  }
  return { status: "sent", retry };
}

/**
 * Keeps the day's totals and the latest run in `cronRuns/{UTC date}`, readable long after
 * Vercel's 1-hour log window. No client rule matches `cronRuns`, so it is server-only.
 */
async function recordRun(db: Firestore, summary: CronRunSummary) {
  try {
    await db
      .collection("cronRuns")
      .doc(cronRunId(summary.startedAt))
      .set(
        {
          runs: FieldValue.increment(1),
          sent: FieldValue.increment(summary.sent),
          failed: FieldValue.increment(summary.failed),
          // Every key is written each time, so the merge replaces the previous run's values.
          lastRun: summary,
        },
        { merge: true },
      );
  } catch (error) {
    console.error("Reminder cron: could not save the run summary", error);
  }
}

function validateNotificationPreferences(preferences: unknown): {
  isValid: boolean;
  errors: string[];
  sanitized: NotificationPreferences | null;
} {
  const errors: string[] = [];

  if (typeof preferences !== "object" || preferences === null) {
    errors.push("Preferences must be an object");
    return { isValid: false, errors, sanitized: null };
  }

  const prefs = preferences as Record<string, unknown>;

  if (typeof prefs.emailNotifications !== "boolean") {
    errors.push("emailNotifications must be a boolean");
  }

  if (
    typeof prefs.notificationDaysBefore !== "number" ||
    prefs.notificationDaysBefore < 1 ||
    prefs.notificationDaysBefore > 30
  ) {
    errors.push("notificationDaysBefore must be a number between 1 and 30");
  }

  if (prefs.emailNotifications && prefs.email) {
    if (typeof prefs.email === "string" && !isValidEmail(prefs.email)) {
      errors.push("Invalid email format");
    }
  } else if (prefs.emailNotifications && !prefs.email) {
    errors.push("Email address required when email notifications are enabled");
  }

  if (typeof prefs.hasConsentedToNotifications !== "boolean") {
    errors.push("hasConsentedToNotifications must be a boolean");
  }

  const sanitized: NotificationPreferences = {
    emailNotifications: Boolean(prefs.emailNotifications),
    notificationDaysBefore: Math.max(1, Math.min(30, Number(prefs.notificationDaysBefore) || 1)),
    email: String(prefs.email || "").trim(),
    hasConsentedToNotifications: Boolean(prefs.hasConsentedToNotifications),
    // Optional and not validated: user docs predating this setting lack the field, and a
    // validation error would silently stop all of their reminders. Absent means opted in.
    notifySubmittedAssessments: prefs.notifySubmittedAssessments !== false,
  };

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: errors.length === 0 ? sanitized : null,
  };
}
