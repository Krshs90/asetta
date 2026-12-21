# Asetta

AI-powered academic planner for students that turns course outlines into organized assessment
trackers with automatic deadline extraction. Built with Next.js, React, TypeScript and Firebase,
it features weighted grade calculations, email reminders, calendar export, and real-time sync
across devices.

## Features

- **AI-powered extraction**: upload a course syllabus and Google Gemini extracts every assessment, due date and weight
- **Assessment tracking**: status tracking (Not started, In progress, Submitted, Missed) and rich-text notes
- **Course color-coding**: give every course its own color with a custom picker (any hex, plus curated presets); subtle dots keep courses recognizable across the assessments, courses and grades views
- **Grade calculator**: weighted grades per course with auto-save and target grade tracking
- **Calendar**: a calendar view with ICS export to Google Calendar, Outlook or Apple Calendar
- **Reminders**: email notifications for upcoming deadlines with customizable timing
- **Multi-semester support**: organize assessments across semesters and courses
- **Light, dark or system theme**
- **Real-time sync** across devices through Firestore

## Repository layout

This is an npm workspaces monorepo with two independent Next.js apps, each deployed as its own
Vercel project. They link to each other by URL only and share no code.

| Path           | App                          | Domain        | Stack                                                       |
| -------------- | ---------------------------- | ------------- | ----------------------------------------------------------- |
| `apps/web`     | The platform                 | asetta.me     | Next.js 15 (Pages Router), React 19, Tailwind v4, shadcn/ui, Firebase Auth and Firestore, Gemini 2.5 Flash, Nodemailer |
| `apps/landing` | The marketing site           | www.asetta.me | Next.js 16 (Pages Router), React 19, Tailwind v4, Motion, Nodemailer |

Other files at the root:

- `docs/AUDIT.md`: the work tracker (open items, batch order, latest baseline); `docs/AUDIT-archive.md` keeps done items and the session log.
- `docs/ops.md`: deploys, the reminder cron, environment variables, Firestore rules, dependency notes.
- `firestore.rules`, `firebase.json`, `.firebaserc`: Firestore security rules and the Firebase CLI config.
- `.github/workflows/ci.yml`: the CI job for both apps.
- `.github/workflows/reminders.yml`: a backstop for the Vercel schedule that sends reminders.
- `CLAUDE.md` and each app's `CLAUDE.md`: rules for AI coding agents, including the writing rules (`apps/web/standards.md` holds the platform's code and design standards). `AGENTS.md` points other agent tools there.
- `scripts/check-copy.mjs`: the copy check (`npm run check:copy`).

## Getting started

You need [Node.js 22](https://nodejs.org) and [Java](https://adoptium.net) 11 or later (for the Firebase emulators). You don't need any accounts or keys.

```bash
git clone https://github.com/P541M/asetta.git
cd asetta
npm install
npm run dev:local
```

`npm run dev:local` starts the platform on http://localhost:3000 with a sample student, and prints the email and password to sign in with. It runs on the Firebase emulators on your machine:

- The first start downloads the emulators, so it takes a minute or two.
- Emails are printed in the terminal, not sent.
- Uploads work without Gemini, but find less. To use Gemini, put your own `GEMINI_API_KEY` in `apps/web/.env.local`.
- Everything resets when you stop it (Ctrl+C).

The marketing site needs no setup: `npm run dev:landing`.

Run every npm command from the repository root. There is one lockfile, at the root.

### With your own Firebase project

To run the platform on real services, copy `apps/web/.env.example` to `apps/web/.env.local`, fill it in, and use `npm run dev:web`. You need a Firebase project with Firestore and Authentication, a Google AI API key and a Gmail account with an app password. `docs/ops.md` ("Environment variables") says what each value is for.

### Checks

The full command list and the verification loop (lint, format, copy check, typecheck, tests, build) are in `CLAUDE.md`. CI runs the same loop.

## Deployment and CI

- **Deploys**: two Vercel projects, `asetta` (`apps/web`) and `asetta-landing` (`apps/landing`), both connected to this repository. A push to `main` deploys both to production; other branches get preview deployments with their own URLs. Details in `docs/ops.md`.
- **CI**: GitHub Actions (`.github/workflows/ci.yml`) runs one job, `verify`, on every push to `main` and every pull request: install, the verification loop from `CLAUDE.md`, then a check that `npm run dev:local` starts and signs in. The build uses harmless placeholder Firebase values; real credentials stay in Vercel.
- **Reminders**: a Vercel schedule (`apps/web/vercel.json`) calls `/api/cron/notifications` every 30 minutes, so reminders go out shortly after 9:30 in each user's time zone. A daily Vercel cron and GitHub Actions (`.github/workflows/reminders.yml`) are the backstops. Details in `docs/ops.md`.
- **`main` is protected**: changes land through a pull request with the `verify` check passing.

## Contributing

Issues and pull requests are welcome. Open an issue before anything bigger than a small fix, so we can agree on the approach first.

- Read `CLAUDE.md` for the checks and the writing rules, and `apps/web/standards.md` before changing the platform.
- `npm run dev:local` runs the platform with sample data and no accounts ("Getting started").
- A contribution is licensed under the same terms as the rest of the code. There is no contributor agreement to sign.

## License

Copyright (C) 2025 Psalm Eleazar Videna and the Asetta contributors.

Asetta's code is free software under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). You can use, change and share it. If you run a changed version that people use over a network, you must offer them its source code.

**The name and the logo are not included.** The license covers the code, not the Asetta name, the logo, the app icons (`apps/*/public/images/` except `product/`) or the link preview image (`apps/landing/public/og.png`). All rights to them are reserved. You can say that your project is based on Asetta, but a version you publish needs its own name, logo and icons.

`.claude/skills/impeccable/` is third-party code under its own license (Apache-2.0, in that folder).

## Let's connect

[![Email](https://img.shields.io/badge/Email-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:videna.psalmeleazar@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/pevidena/)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/P541M)
