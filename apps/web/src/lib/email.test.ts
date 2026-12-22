import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// nodemailer is replaced by fake transports, so nothing here opens a connection.
const { transports } = vi.hoisted(() => ({
  transports: [] as {
    options: Record<string, unknown>;
    verify: ReturnType<typeof vi.fn>;
    sendMail: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  }[],
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: (options: Record<string, unknown>) => {
      const transport = {
        options,
        verify: vi.fn(async () => true),
        sendMail: vi.fn(async () => ({})),
        close: vi.fn(),
      };
      transports.push(transport);
      return transport;
    },
  },
}));

const { createReminderMailer, sendWelcomeEmail } = await import("./email");

const details = {
  assessmentTitle: "Lab 4",
  courseName: "CIS 3760",
  dueDate: "2026-10-21",
  dueTime: "23:59",
  daysUntilDue: 2,
};

/** The transport the latest `createReminderMailer()` made. */
const latestPool = () => transports[transports.length - 1];

beforeEach(() => {
  vi.stubEnv("EMAIL_USER", "sender@example.test");
  vi.stubEnv("EMAIL_APP_PASSWORD", "app-password");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createReminderMailer", () => {
  it("checks the Gmail login once for all of a run's emails", async () => {
    const mailer = createReminderMailer();
    const pool = latestPool();
    const sendOne = async (to: string) => {
      expect(await mailer.canSend()).toBe(true);
      await mailer.send(to, [details]);
    };
    await Promise.all([sendOne("a@example.test"), sendOne("b@example.test")]);
    await sendOne("c@example.test");

    expect(pool.verify).toHaveBeenCalledTimes(1);
    expect(pool.sendMail).toHaveBeenCalledTimes(3);
    expect(pool.sendMail).toHaveBeenLastCalledWith(
      expect.objectContaining({ to: "c@example.test", from: '"Asetta" <sender@example.test>' }),
    );
  });

  it("sends over a few pooled Gmail connections, closed at the end of the run", () => {
    const mailer = createReminderMailer();
    const pool = latestPool();
    expect(pool.options).toMatchObject({ service: "gmail", pool: true, maxConnections: 3 });
    mailer.close();
    expect(pool.close).toHaveBeenCalledTimes(1);
  });

  it("doesn't check a failed login again in the same run, and logs its codes only", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const mailer = createReminderMailer();
    const pool = latestPool();
    pool.verify.mockRejectedValue(
      Object.assign(new Error("Invalid login for sender@example.test"), {
        code: "EAUTH",
        responseCode: 535,
      }),
    );

    expect(await Promise.all([mailer.canSend(), mailer.canSend()])).toEqual([false, false]);
    expect(await mailer.canSend()).toBe(false);
    expect(pool.verify).toHaveBeenCalledTimes(1);
    expect(logged).toHaveBeenCalledTimes(1);
    expect(logged.mock.calls[0][1]).toEqual({ code: "EAUTH", responseCode: 535 });
    logged.mockRestore();
  });

  it("can't send when a Gmail setting is missing, and never connects", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("EMAIL_APP_PASSWORD", "");
    const mailer = createReminderMailer();
    const pool = latestPool();
    expect(await mailer.canSend()).toBe(false);
    expect(logged.mock.calls[0][0]).toContain("EMAIL_APP_PASSWORD");
    await expect(mailer.send("a@example.test", [details])).rejects.toThrow("EMAIL_APP_PASSWORD");
    expect(pool.verify).not.toHaveBeenCalled();
    expect(pool.sendMail).not.toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("one email per request", () => {
  it("verifies the login before each welcome email", async () => {
    // The only transport that isn't a pool: the module's own, made when it loaded
    const oneOff = transports.filter((transport) => !transport.options.pool);
    expect(oneOff).toHaveLength(1);
    const [transporter] = oneOff;
    transporter.verify.mockClear();
    transporter.sendMail.mockClear();
    await sendWelcomeEmail("a@example.test");
    await sendWelcomeEmail("b@example.test");
    expect(transporter.verify).toHaveBeenCalledTimes(2);
    expect(transporter.sendMail).toHaveBeenCalledTimes(2);
  });
});

describe("on the emulators (npm run dev:local)", () => {
  it("prints the email instead of sending it, with no Gmail settings", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
    vi.stubEnv("EMAIL_USER", "");
    vi.stubEnv("EMAIL_APP_PASSWORD", "");
    const printed = vi.spyOn(console, "log").mockImplementation(() => {});
    const mailer = createReminderMailer();
    expect(await mailer.canSend()).toBe(true);
    await mailer.send("a@example.test", [details]);

    expect(latestPool().verify).not.toHaveBeenCalled();
    expect(latestPool().sendMail).not.toHaveBeenCalled();
    const output = printed.mock.calls.flat().join(" ");
    expect(output).toContain("a@example.test");
    expect(output).toContain("Lab 4");
    printed.mockRestore();
  });

  it("still sends in production, whatever the environment holds", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
    const mailer = createReminderMailer();
    await mailer.send("a@example.test", [details]);
    expect(latestPool().sendMail).toHaveBeenCalledTimes(1);
  });
});
