# Asetta

**Know what's due. Know what you need.**

Asetta is a free planner for university and college students. Upload your course outlines and it lists what's due, tracks your grades, and works out what you need on the rest of each course.

[Website](https://www.asetta.me) · [Try Asetta](https://asetta.me/register)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/landing/public/images/product/overview-dark.png">
  <img src="apps/landing/public/images/product/overview.png" alt="Asetta's Overview page: an overdue assignment, the week ahead with a midterm on Tuesday, five courses with their current grades and targets, and a chart of how much is due each week.">
</picture>

The Overview page, with a sample term.

## What it does

- **Reads your course outlines.** Upload the PDFs, and Google Gemini finds the assessments with their due dates and weights. You can correct anything it got wrong, and unclear dates are flagged for you to check. You can also add assessments by hand.
- **Shows what's next.** The Overview has what's overdue, the week ahead, where each course stands, and how much is due each week of the term.
- **Works out what you need.** Enter your marks and set a target, and each course shows your current grade and the average you need on what's left.
- **Keeps every assessment in one list,** with its status, weight and your notes. Past semesters stay there when a new one starts.
- **Puts deadlines on a calendar,** which you can export to Google Calendar, Outlook or Apple Calendar.
- **Reminds you by email** if you turn it on, from 1 to 30 days before something is due.
- **Works on your laptop and your phone.** Changes show up on every device you're signed in on. Pick a light or dark theme and one of eight colors.

## Getting started

You need [Node.js 22](https://nodejs.org) and [Java](https://adoptium.net) 11 or later (for the Firebase emulators). You don't need any accounts or keys.

```bash
git clone https://github.com/P541M/asetta.git
cd asetta
npm install
npm run dev:local
```

This starts the platform on http://localhost:3000 with a sample student, and prints the email and password to sign in with. Everything runs on your machine:

- The first start downloads the emulators, so it takes a minute or two.
- Emails are printed in the terminal, not sent.
- Uploads work without Gemini, but find less. To use Gemini, put your own `GEMINI_API_KEY` in `apps/web/.env.local`.
- Everything resets when you stop it (Ctrl+C).

The marketing site needs no setup either: `npm run dev:landing`.

Run every npm command from the root of the repository. To use a real Firebase project instead of the emulators, see [Your own Firebase project](docs/ops.md#your-own-firebase-project).

## How it's built

The repository holds two separate Next.js apps that share no code.

| Folder         | What it is                              | Built with                                                        |
| -------------- | --------------------------------------- | ----------------------------------------------------------------- |
| `apps/web`     | The platform, which students sign in to | Next.js, React, TypeScript, Tailwind CSS, Firebase, Google Gemini |
| `apps/landing` | The marketing site                      | Next.js, React, TypeScript, Tailwind CSS                          |

[CLAUDE.md](CLAUDE.md) has the layout, every command and the project's rules, and says what each of the other docs is for. [docs/ops.md](docs/ops.md) covers how Asetta is deployed and run.

## Contributing

Issues and pull requests are welcome, from students and from anyone else. Start with [CONTRIBUTING.md](CONTRIBUTING.md). To report a bug, suggest an idea or find something to work on, go to the [issues](https://github.com/P541M/asetta/issues).

## Security

Please report security problems privately, not in a public issue. [SECURITY.md](SECURITY.md) says how.

## License

Copyright (C) 2025 Psalm Eleazar Videna and the Asetta contributors.

Asetta's code is free software under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). You can use, change and share it. If you run a changed version that people use over a network, you must offer them its source code.

**The name and the logo are not included.** The license covers the code, not the Asetta name, the logo, the app icons (`apps/*/public/images/` except `product/`) or the link preview image (`apps/landing/public/og.png`). All rights to them are reserved. You can say that your project is based on Asetta, but a version you publish needs its own name, logo and icons.

`.claude/skills/impeccable/` is third-party code under its own license (Apache-2.0, in that folder).
