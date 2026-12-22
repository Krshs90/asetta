import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DueReminder } from "./reminderSchedule";

// nodemailer is replaced by a fake Gmail, so nothing here opens a connection.
const { login, sendMail } = vi.hoisted(() => ({ login: vi.fn(), sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ verify: login, sendMail, close: vi.fn() }) },
}));

// A whole run asks firebase-admin for its database; each test puts its own here.
const admin = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("./firebase-admin", () => ({ getAdmin: async () => ({}) }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => ({}) }));
vi.mock("firebase-admin/firestore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("firebase-admin/firestore")>()),
  getFirestore: () => admin.db,
}));

const { createReminderMailer } = await import("./email");
const { checkAndSendNotifications, sendReminders } = await import("./notifications");

type Doc = Record<string, unknown>;

/** The `notifications` collection in memory: only the calls `sendReminders` makes. */
function fakeRecords(initial: Record<string, Doc> = {}) {
  const records = new Map(Object.entries(initial));
  const write = (id: string, changes: Doc) => {
    const merged = { ...records.get(id), ...changes };
    for (const [key, value] of Object.entries(merged)) {
      if (value instanceof FieldValue) delete merged[key];
    }
    records.set(id, merged);
  };
  type Ref = { id: string };
  const getAll = async (...refs: Ref[]) =>
    refs.map(({ id }) => {
      const data = records.get(id);
      return { exists: data !== undefined, get: (key: string) => data?.[key] };
    });
  // One transaction at a time, as Firestore's locks make two over the same records
  let last: Promise<unknown> = Promise.resolve();
  const db = {
    collection: () => ({ doc: (id: string) => ({ id }) }),
    getAll,
    runTransaction: (run: (transaction: unknown) => Promise<unknown>) =>
      (last = last.then(() => run({ getAll, set: (ref: Ref, data: Doc) => write(ref.id, data) }))),
    batch: () => {
      const updates: [string, Doc][] = [];
      return {
        update: (ref: Ref, changes: Doc) => updates.push([ref.id, changes]),
        commit: async () => updates.forEach(([id, changes]) => write(id, changes)),
      };
    },
  };
  return { db: db as unknown as Firestore, records };
}

/** Everything one run reads and writes: `count` students, each due one reminder at `runTime(0)`. */
function fakeStudents(count: number) {
  const { db: recordsDb } = fakeRecords();
  const nextReminderAt = new Map(
    Array.from({ length: count }, (_, index) => [`s${index + 1}`, runTime(0)]),
  );
  const savedRuns: unknown[] = [];

  const result = (docs: unknown[]) => ({ size: docs.length, docs });
  const assessments = (uid: string) => {
    const data = {
      dueDate: "2026-10-21",
      dueTime: "23:59",
      status: "Not started",
      assignmentName: `Lab ${uid}`,
      courseName: "CIS 3760",
    };
    const query = {
      where: () => query,
      select: () => query,
      get: async () => result([{ id: "a1", data: () => data }]),
    };
    return query;
  };
  const student = (uid: string) => ({
    id: uid,
    data: () => ({
      timeZone: "America/Toronto",
      emailNotifications: true,
      hasConsentedToNotifications: true,
      notificationDaysBefore: 2,
      email: `${uid}@example.test`,
      verifiedEmail: `${uid}@example.test`,
    }),
    ref: {
      collection: () => ({
        select: () => ({
          get: async () => result([{ ref: { collection: () => assessments(uid) } }]),
        }),
      }),
      update: async (changes: { nextReminderAt: Date }) =>
        nextReminderAt.set(uid, changes.nextReminderAt),
    },
  });

  const collections: Record<string, unknown> = {
    // The one-time step and the day's sweep are already done
    migrations: {
      doc: () => ({
        create: async () => {
          throw Object.assign(new Error("Already exists"), { code: 6 });
        },
      }),
    },
    cronRuns: {
      doc: () => ({
        get: async () => ({ get: () => runTime(0) }),
        set: async (changes: Doc) => savedRuns.push(changes.lastRun),
      }),
    },
    users: {
      where: (_field: string, _operator: string, now: Date) => ({
        get: async () =>
          result([...nextReminderAt].filter(([, at]) => at <= now).map(([uid]) => student(uid))),
      }),
    },
  };
  admin.db = {
    ...recordsDb,
    collection: (name: string) => collections[name] ?? recordsDb.collection(name),
  };
  return { nextReminderAt, savedRuns };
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

const recordId = (assessmentId: string) => `u1_${assessmentId}_2026-10-19`;

/** One run for one student with these assessments due for a reminder. */
const run = (db: Firestore, now: Date, assessmentIds: string[]) =>
  sendReminders(db, createReminderMailer(), {
    uid: "u1",
    getRecipient: async () => "student@example.test",
    reminders: assessmentIds.map(reminder),
    names: new Map(
      assessmentIds.map((id) => [id, { assessmentTitle: `Lab ${id}`, courseName: "CIS 3760" }]),
    ),
    now,
  });

/** The assessments each email listed, in the order the emails went out. */
const emailed = () =>
  sendMail.mock.calls.map(([mail]) =>
    [...String(mail.text).matchAll(/^Lab (\w+)$/gm)].map((m) => m[1]),
  );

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

describe("sendReminders", () => {
  it("sends one email for everything due, and nothing when run again", async () => {
    const { db, records } = fakeRecords();
    expect(await run(db, runTime(0), ["a1", "a2", "a3", "a4"])).toEqual({
      status: "sent",
      retry: false,
    });
    expect(await run(db, runTime(1), ["a1", "a2", "a3", "a4"])).toEqual({
      status: "skipped",
      retry: false,
    });
    expect(emailed()).toEqual([["a1", "a2", "a3", "a4"]]);
    for (const id of ["a1", "a2", "a3", "a4"]) {
      expect(records.get(recordId(id))).toMatchObject({
        assessmentId: id,
        assessmentTitle: `Lab ${id}`,
        status: "sent",
        attempts: 1,
      });
    }
  });

  it("sends one email when two runs overlap", async () => {
    const { db } = fakeRecords();
    const outcomes = await Promise.all([
      run(db, runTime(0), ["a1", "a2"]),
      run(db, runTime(0), ["a1", "a2"]),
    ]);
    expect(outcomes).toEqual([
      { status: "sent", retry: false },
      { status: "skipped", retry: true },
    ]);
    expect(emailed()).toEqual([["a1", "a2"]]);
  });

  it("leaves out what was already sent when an assessment comes due later the same day", async () => {
    const { db } = fakeRecords();
    await run(db, runTime(0), ["a1", "a2"]);
    expect(await run(db, runTime(4), ["a1", "a2", "a3"])).toEqual({ status: "sent", retry: false });
    expect(emailed()).toEqual([["a1", "a2"], ["a3"]]);
  });

  it("tries a failed email again in one piece, without repeating what was sent", async () => {
    const { db, records } = fakeRecords();
    await run(db, runTime(0), ["a1"]);
    sendMail.mockClear();

    sendMail.mockRejectedValueOnce(new Error("Mailbox unavailable"));
    expect(await run(db, runTime(1), ["a1", "a2", "a3"])).toEqual({
      status: "failed",
      retry: true,
    });
    for (const id of ["a2", "a3"]) {
      expect(records.get(recordId(id))).toMatchObject({
        status: "failed",
        attempts: 1,
        error: "Mailbox unavailable",
      });
    }
    expect(records.get(recordId("a1"))).toMatchObject({ status: "sent", attempts: 1 });

    expect(await run(db, runTime(2), ["a1", "a2", "a3"])).toEqual({ status: "sent", retry: false });
    expect(emailed()).toEqual([
      ["a2", "a3"],
      ["a2", "a3"],
    ]);
    expect(records.get(recordId("a2"))).toMatchObject({ status: "sent", attempts: 2 });
    expect(records.get(recordId("a2"))).not.toHaveProperty("error");
  });

  it("stops after three tries, and still sends an assessment that has tries left", async () => {
    const { db } = fakeRecords();
    sendMail.mockRejectedValue(new Error("Mailbox unavailable"));
    expect((await run(db, runTime(0), ["a1"])).retry).toBe(true);
    expect((await run(db, runTime(1), ["a1"])).retry).toBe(true);
    expect(await run(db, runTime(2), ["a1"])).toEqual({ status: "failed", retry: false });

    sendMail.mockReset().mockResolvedValue({});
    expect(await run(db, runTime(3), ["a1", "a2"])).toEqual({ status: "sent", retry: false });
    expect(emailed()).toEqual([["a2"]]);
  });

  it("looks again for a reminder another run is busy with", async () => {
    const { db } = fakeRecords({
      [recordId("a1")]: { status: "sending", attempts: 1, lastAttemptAt: runTime(0) },
    });
    expect(await run(db, runTime(0), ["a1", "a2"])).toEqual({ status: "sent", retry: true });
    expect(emailed()).toEqual([["a2"]]);
  });

  it("holds reminders while the email login fails, then sends them once", async () => {
    const { db, records } = fakeRecords();
    login.mockRejectedValue(new Error("Invalid login"));

    // More runs than a reminder has tries
    for (let index = 0; index < 5; index++) {
      expect(await run(db, runTime(index), ["a1", "a2"])).toEqual({ status: "held", retry: true });
    }
    expect(records.size).toBe(0);
    expect(sendMail).not.toHaveBeenCalled();
    expect(login).toHaveBeenCalledTimes(5);

    login.mockResolvedValue(true);
    expect(await run(db, runTime(5), ["a1", "a2"])).toEqual({ status: "sent", retry: false });
    await run(db, runTime(6), ["a1", "a2"]);
    expect(emailed()).toEqual([["a1", "a2"]]);
    expect(records.get(recordId("a1"))).toMatchObject({ status: "sent", attempts: 1 });
  });

  it("leaves the tries a reminder has already used as they were while the login fails", async () => {
    const failed = { status: "failed", attempts: 2, lastAttemptAt: runTime(0) };
    const { db, records } = fakeRecords({ [recordId("a1")]: failed });

    login.mockRejectedValue(new Error("Invalid login"));
    await run(db, runTime(1), ["a1"]);
    expect(records.get(recordId("a1"))).toEqual(failed);

    login.mockResolvedValue(true);
    await run(db, runTime(2), ["a1"]);
    expect(records.get(recordId("a1"))).toMatchObject({ status: "sent", attempts: 3 });
  });

  it("checks no login and looks up no address when everything has gone out, or nothing is due", async () => {
    const { db } = fakeRecords({ [recordId("a1")]: { status: "sent", attempts: 1 } });
    const getRecipient = vi.fn(async () => "student@example.test");
    for (const reminders of [[reminder("a1")], []]) {
      expect(
        await sendReminders(db, createReminderMailer(), {
          uid: "u1",
          getRecipient,
          reminders,
          names: new Map(),
          now: runTime(1),
        }),
      ).toEqual({ status: "skipped", retry: false });
    }
    expect(getRecipient).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
  });
});

describe("checkAndSendNotifications", () => {
  // A pretend clock far from the moment the runs are given, which must not count as elapsed time
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 1, 9, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const emailsTake = (ms: number) =>
    sendMail.mockImplementation(() => new Promise((resolve) => setTimeout(resolve, ms)));

  const runAll = async (now: Date) => {
    const summary = checkAndSendNotifications(now);
    await vi.runAllTimersAsync();
    return summary;
  };

  const students = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => `s${from + index}`);

  it("takes on no new students after 240 seconds, and the next run reaches the ones left", async () => {
    const { nextReminderAt, savedRuns } = fakeStudents(35);
    emailsTake(90_000);

    // Ten at a time, so the third ten start at 180 seconds and are finished at 270
    const summary = await runAll(runTime(0));
    expect(summary).toMatchObject({
      durationMs: 270_000,
      users: 35,
      sent: 30,
      stoppedEarly: true,
      usersLeft: 5,
      userErrors: 0,
      error: null,
    });
    expect(savedRuns).toEqual([summary]);
    expect(emailed().flat()).toEqual(students(1, 30));
    for (const uid of students(31, 35)) expect(nextReminderAt.get(uid)).toEqual(runTime(0));

    sendMail.mockClear();
    expect(await runAll(runTime(1))).toMatchObject({
      users: 5,
      sent: 5,
      stoppedEarly: false,
      usersLeft: 0,
    });
    expect(emailed().flat()).toEqual(students(31, 35));
  });

  it.each([
    [239_999, { sent: 12, stoppedEarly: false, usersLeft: 0 }],
    [240_000, { sent: 10, stoppedEarly: true, usersLeft: 2 }],
  ])("when a place frees up after %i ms, reports %o", async (ms, expected) => {
    fakeStudents(12);
    emailsTake(ms);
    expect(await runAll(runTime(0))).toMatchObject({ users: 12, ...expected });
  });
});
