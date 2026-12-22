import type { NextApiRequest, NextApiResponse } from "next";
import { confirmAddressEmail, reminderEmail, welcomeEmail } from "../../../lib/emailTemplates";
import type { EmailContent } from "../../../lib/emailTemplates";

const VARIANTS = [
  ["Reminder, due in 3 days", "email=reminder"],
  ["Reminder, due tomorrow", "email=reminder&days=1"],
  ["Reminder, five assessments on one day", "email=reminder&count=5"],
  [
    "Reminder, five assessments over three days (a late one catching up)",
    "email=reminder&count=5&days=1,3",
  ],
  ["Welcome, verified address (Google sign-up)", "email=welcome&name=Sam%20Lee"],
  ["Welcome, unverified address (password sign-up)", "email=welcome"],
  ["Confirm a notification address", "email=confirm"],
];

const SAMPLES = [
  { assessmentTitle: "Quiz 4", courseName: "MATH 1200", dueTime: "09:00" },
  { assessmentTitle: "Essay outline", courseName: "ENGL 1080", dueTime: "17:00" },
  { assessmentTitle: "Lab report 2", courseName: "CHEM 1010", dueTime: "23:59" },
  { assessmentTitle: "Assignment 3", courseName: "CIS 2750", dueTime: "23:59" },
  { assessmentTitle: "Reading response 5", courseName: "HIST 1010", dueTime: "23:59" },
];

/** The local day `days` from now, as YYYY-MM-DD. */
function localDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function render(req: NextApiRequest, appUrl: string): EmailContent | null {
  const { email, name, days, count } = req.query;
  if (email === "welcome") {
    return welcomeEmail(typeof name === "string" ? name : undefined, appUrl);
  }
  if (email === "confirm") {
    return confirmAddressEmail(`${appUrl}/confirm-email?uid=preview&token=preview`, appUrl);
  }
  if (email === "reminder") {
    const inDays = String(days ?? 3)
      .split(",")
      .map((value) => Math.max(0, Math.min(30, Number(value) || 0)));
    const total = Math.max(1, Math.min(SAMPLES.length, Number(count ?? 1) || 1));
    return reminderEmail(
      SAMPLES.slice(0, total).map((sample, index) => {
        const daysUntilDue = inDays[Math.min(index, inDays.length - 1)];
        return { ...sample, dueDate: localDate(daysUntilDue), daysUntilDue };
      }),
      appUrl,
    );
  }
  return null;
}

/**
 * Dev only: renders the outgoing emails with sample data so they can be reviewed without sending.
 * Links and the logo point at this dev server. `format=text` shows the subject and plain text.
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV !== "development") {
    return res.status(404).end();
  }

  const appUrl = `http://${req.headers.host}`;
  const content = render(req, appUrl);

  if (!content) {
    const links = VARIANTS.map(
      ([label, query]) =>
        `<li>${label}: <a href="?${query}">HTML</a> · <a href="?${query}&format=text">text</a></li>`,
    ).join("");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(`<!DOCTYPE html><title>Email preview</title><ul>${links}</ul>`);
  }

  if (req.query.format === "text") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(`Subject: ${content.subject}\n\n${content.text}\n`);
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(content.html);
}
