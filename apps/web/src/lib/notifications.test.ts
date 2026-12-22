import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DueReminder } from "./reminderSchedule";

// nodemailer is replaced by a fake Gmail, so nothing here opens a connection.
const { login, sendMail } = vi.hoisted(() => ({ login: vi.fn(), sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ verify: login, sendMail, close: vi.fn() }) },
}));

const { createReminderMailer } = await import("./email");
const { sendReminder } = await import("./notifications");

type Doc = Record<string, unknown>;

/** The `notifications` collection in memory: only the calls `sendReminder` makes. */
function fakeRecords(initial: Record<string, Doc> = {}) {
  const records = new Map(Object.entries(initial));
  const write = (id: string, changes: Doc) => {
    const merged = { ...records.get(id), ...changes };
    for (const [key, value] of Object.entries(merged)) {
      if (value instanceof FieldValue) delete merged[key];
    }
    records.set(id, merged);
  };
  const docRef = (id: string) => ({
    id,
    get: async () => ({ exists: records.has(id), get: (key: string) => records.get(id)?.[key] }),
    update: async (changes: Doc) => write(id, changes),
  });
  type Ref = ReturnType<typeof docRef>;
  const db = {
    collection: () => ({ doc: docRef }),
    runTransaction: async (run: (transaction: unknown) => Promise<unknown>) =>
      run({ get: (ref: Ref) => ref.get(), set: (ref: Ref, data: Doc) => write(ref.id, data) }),
  };
  return { db: db as unknown as Firestore, records };
}

const reminder = (assessmentId: string): DueReminder => ({
  assessmentId,
  targetDay: "2026-10-19",
  daysUntilDue: 2,
  dueDate: "2026-10-21",
  dueTime: "23:59",
});

/** The time of the nth half-hourly run from 9:30 in Toronto on October 19. */
const runTime = (run: number) => new Date(Date.UTC(2026, 9, 19, 13, 30 + 30 * run));

/** One run for one student with these assessments due for a reminder. */
async function run(db: Firestore, now: Date, assessmentIds: string[]) {
  const mailer = createReminderMailer();
  const outcomes = [];
  for (const assessmentId of assessmentIds) {
    outcomes.push(
      await sendReminder(db, mailer, {
        uid: "u1",
        getRecipient: async () => "student@example.test",
        reminder: reminder(assessmentId),
        names: { assessmentTitle: "Lab 4", courseName: "CIS 3760" },
        now,
      }),
    );
  }
  return outcomes;
}

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("EMAIL_USER", "sender@example.test");
  vi.stubEnv("EMAIL_APP_PASSWORD", "app-password");
  login.mockReset().mockResolvedValue(true);
  sendMail.mockReset().mockResolvedValue({});
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  logged.mockRestore();
  vi.unstubAllEnvs();
});

describe("sendReminder", () => {
  it("holds reminders while the email login fails, then sends each one once", async () => {
    const { db, records } = fakeRecords();
    login.mockRejectedValue(new Error("Invalid login"));

    // More runs than a reminder has tries
    for (let index = 0; index < 5; index++) {
      expect(await run(db, runTime(index), ["a1", "a2"])).toEqual([
        { status: "held", retry: true },
        { status: "held", retry: true },
      ]);
    }
    expect(records.size).toBe(0);
    expect(sendMail).not.toHaveBeenCalled();
    expect(login).toHaveBeenCalledTimes(5);

    login.mockResolvedValue(true);
    expect(await run(db, runTime(5), ["a1", "a2"])).toEqual([
      { status: "sent", retry: false },
      { status: "sent", retry: false },
    ]);
    expect([...records.values()]).toEqual([
      expect.objectContaining({ assessmentId: "a1", status: "sent", attempts: 1 }),
      expect.objectContaining({ assessmentId: "a2", status: "sent", attempts: 1 }),
    ]);

    await run(db, runTime(6), ["a1", "a2"]);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("leaves the tries a reminder has already used as they were", async () => {
    const id = "u1_a1_2026-10-19";
    const failed = { status: "failed", attempts: 2, lastAttemptAt: runTime(0) };
    const { db, records } = fakeRecords({ [id]: failed });

    login.mockRejectedValue(new Error("Invalid login"));
    await run(db, runTime(1), ["a1"]);
    expect(records.get(id)).toEqual(failed);

    login.mockResolvedValue(true);
    await run(db, runTime(2), ["a1"]);
    expect(records.get(id)).toMatchObject({ status: "sent", attempts: 3 });
  });

  it("still counts a try when the login works and the email is refused", async () => {
    const { db, records } = fakeRecords();
    sendMail.mockRejectedValue(new Error("Mailbox unavailable"));
    expect(await run(db, runTime(0), ["a1"])).toEqual([{ status: "failed", retry: true }]);
    expect(records.get("u1_a1_2026-10-19")).toMatchObject({ status: "failed", attempts: 1 });
  });

  it("doesn't check the login when everything has gone out", async () => {
    const { db } = fakeRecords({ "u1_a1_2026-10-19": { status: "sent", attempts: 1 } });
    expect(await run(db, runTime(1), ["a1"])).toEqual([{ status: "skipped", retry: false }]);
    expect(login).not.toHaveBeenCalled();
  });
});
