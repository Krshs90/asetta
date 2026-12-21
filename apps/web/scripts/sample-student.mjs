/** The account `npm run dev:local` starts with. It exists only on the emulators. */
export const SAMPLE_LOGIN = { email: "student@example.com", password: "asetta-local" };

const SEASONS = ["Winter", "Summer", "Fall"];

/** [assessment, days from today, time, weight, status, mark, extra fields] */
const COURSES = {
  "BIOL 1090": {
    color: "#0D9488",
    targetGrade: 85,
    items: [
      ["Lab 1: Microscopy", -45, "17:00", 5, "Submitted", 92],
      ["Quiz 1", -38, "23:59", 5, "Submitted", 80],
      ["Lab 2: Osmosis", -31, "17:00", 10, "Submitted", 88],
      ["Midterm exam", -19, "10:00", 25, "Submitted", 84],
      ["Lab 3: Enzymes", 1, "17:00", 5, "In progress"],
      ["Lab report", 15, "23:59", 15, "Not started"],
      ["Final exam", 45, "14:00", 35, "Not started"],
    ],
  },
  "CIS 2750": {
    color: "#3B82F6",
    targetGrade: 80,
    items: [
      ["Assignment 1", -28, "23:59", 10, "Submitted", 95],
      ["Assignment 2", 0, "23:59", 10, "In progress"],
      [
        "Midterm",
        6,
        "18:00",
        25,
        "Not started",
        null,
        { notes: "<p>Covers lectures 1 to 9: pointers, memory and file I/O.</p>" },
      ],
      ["Assignment 3", 24, "23:59", 15, "Not started"],
      ["Final project", 41, "23:59", 40, "Not started"],
    ],
  },
  "ECON 1050": {
    color: "#A16207",
    targetGrade: 75,
    items: [
      ["Problem set 1", -33, "23:59", 5, "Submitted", 78],
      ["Problem set 2", -12, "23:59", 5, "Missed", 0],
      ["Problem set 3", -2, "23:59", 5, "Not started"],
      ["Midterm", 4, "13:00", 30, "Not started"],
      ["Final exam", 48, "09:00", 55, "Not started"],
    ],
  },
  // No color saved: it shows the default the app picks from the course name
  "PSYC 1000": {
    targetGrade: 85,
    items: [
      ["Reflection 1", -35, "23:59", 10, "Submitted", 90],
      ["Reflection 2", -14, "23:59", 10, "Submitted", null],
      ["Midterm", 11, "11:30", 30, "Not started"],
      // What an upload saves when the outline has no usable date: today, flagged
      ["Research participation", 0, "23:59", 5, "Not started", null, { needsReview: true }],
      ["Final exam", 46, "19:00", 45, "Not started"],
    ],
  },
};

function localDate(today, days) {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The sample account's docs, as `{ path, data }` with the path under `users/{uid}` (the user doc's
 * is empty). Every date counts from `today`, so there is always something late, due soon and graded.
 *
 * @param {Date} today
 * @param {string} timeZone
 * @returns {{ path: string, data: Record<string, unknown> }[]}
 */
export function sampleDocs(today, timeZone) {
  const season = Math.floor(today.getMonth() / 4);
  const year = today.getFullYear();
  const current = "semesters/current";
  const createdAt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 50);

  const docs = [
    {
      path: "",
      data: {
        displayName: "Sam",
        email: SAMPLE_LOGIN.email,
        institution: "Example University",
        createdAt,
        lastLogin: createdAt,
        hasCompletedOnboarding: true,
        onboardingCompletedAt: createdAt,
        hasConsentedToNotifications: true,
        emailNotifications: true,
        notificationDaysBefore: 2,
        timeZone,
        // Due at once, so the reminder job picks this account up on its first run
        nextReminderAt: today,
      },
    },
    { path: current, data: { name: `${SEASONS[season]} ${year}`, order: 0, createdAt } },
    {
      path: "semesters/next",
      data: {
        name: `${SEASONS[(season + 1) % 3]} ${season === 2 ? year + 1 : year}`,
        order: 1,
        createdAt,
      },
    },
  ];

  for (const [courseName, { items, ...preferences }] of Object.entries(COURSES)) {
    docs.push({ path: `${current}/coursePreferences/${courseName}`, data: preferences });
    items.forEach(([assignmentName, days, dueTime, weight, status, mark, extra], index) => {
      docs.push({
        path: `${current}/assessments/${courseName.replace(" ", "-")}-${index + 1}`,
        data: {
          courseName,
          assignmentName,
          dueDate: localDate(today, days),
          dueTime,
          weight,
          status,
          ...(mark == null ? {} : { mark }),
          ...extra,
          createdAt,
        },
      });
    });
  }
  return docs;
}
