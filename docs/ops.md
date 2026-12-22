# Operations

How Asetta is deployed and run: the Vercel projects, the reminder cron, environment variables,
Firestore rules, the dependency audit policy, the baseline numbers, and the gotchas of this repo and
the Windows dev machine. Planned changes live in the
[issues](https://github.com/P541M/asetta/issues); this file describes what is true today.

## Vercel

| Project          | App            | Domain          | Config                                             |
| ---------------- | -------------- | --------------- | -------------------------------------------------- |
| `asetta`         | `apps/web`     | `asetta.me`     | `apps/web/vercel.json` (schedule, cron, functions) |
| `asetta-landing` | `apps/landing` | `www.asetta.me` | none (Next.js defaults)                            |

- Both projects are on the Hobby plan, Node 22.x, framework Next.js.
- A push to `main` deploys both to production; every other branch gets preview deployments.
- Vercel Authentication is on for previews and the generated `*.vercel.app` URLs: opening a
  preview needs a Vercel login. The custom domains are public.
- The platform's redirects (`apps/web/next.config.ts`) read `VERCEL_ENV`, which Vercel sets at
  build time: only a `production` build sends `/` to the marketing site (308). A preview, and
  `npm run dev:web`, send `/` to `/login` (307). `NODE_ENV` can't tell them apart: Vercel builds
  previews with `NODE_ENV=production`. The landing's Login and Get started links always point at
  production (`APP_URL` in `apps/landing/src/lib/site.ts`), previews included.
- Hobby limits that shape the code: runtime logs are kept for 1 hour. A cron job (`crons`) runs at
  most once a day and fires anywhere within its scheduled hour. A schedule (`schedules`, Vercel's
  replacement for cron jobs, in beta) runs at most every 15 minutes and starts up to 15 minutes
  after its scheduled time; the team gets 5,000 schedule runs a billing period, then Vercel skips
  the rest (every 30 minutes is about 1,490 a month).
- Function limits in `apps/web/vercel.json`: the cron and upload routes both have
  `maxDuration: 300`, the plan's maximum. An upload stopped there has already saved some files and
  returns none to the day's count, so the limit is set well above what 10 files need.
  - Vercel's docs (checked 2026-12-21) give Hobby functions on Fluid compute a 300-second default
    and maximum. Fluid compute is the default for projects created after April 23, 2025, and
    `asetta` was created on May 8, 2025. The Vercel MCP's project read doesn't show the setting;
    it is under Settings, Functions, Fluid Compute in the dashboard.
  - A `maxDuration` in `vercel.json` overrides the default in both directions: the cron's old
    `10` held it to 10 seconds.
  - `vercel.json` has no `memory` or `version`. With Fluid compute, memory can't be set there
    (Hobby is fixed at 2 GB and 1 vCPU), and `version` is a retired property.
- The cron route has no `regions` config on purpose: it was never a valid key for Pages Router
  API routes, so the function runs in the project's default region. Pin a region in the Vercel
  project settings if that is ever needed.

**Never authorize a fork's preview.** Vercel asks before it builds a pull request from a fork (Git
Fork Protection, on for both projects). A preview doesn't get the secrets ("Environment variables"),
but it would still run a stranger's code on our account, at our URLs. CI checks forks without any
secrets.

## GitHub

The repo is public (`P541M/asetta`). What its settings do:

- `main` takes changes only through a pull request with `verify` passing (the "Protect main" ruleset);
  nobody can force-push or delete it.
- `verify` is the one CI job (`.github/workflows/ci.yml`). It runs on every pull request and on every
  push to `main`.
- Secret scanning and push protection stop a known kind of key from being pushed. Dependabot alerts
  list vulnerable dependencies, privately. Dependabot's own pull requests are off: "Dependencies and
  `npm audit`" says how updates are done.
- Security reports arrive privately under Security, Advisories (`SECURITY.md`).
- A first-time contributor's CI run waits for approval. Runs from forks get no secrets and a
  read-only token.
- A merged branch is deleted.

## Reminder cron

- Reminders go out at 9:30 in each user's own time zone. One trigger and two backstops call
  `GET /api/cron/notifications` with `Authorization: Bearer <CRON_SECRET>`:
  - **The Vercel schedule** (`reminders` under `schedules` in `apps/web/vercel.json`) at :00 and
    :30 past every hour (UTC). Vercel starts each run within 15 minutes, so reminders go out
    between 9:30 and 9:45 (by 10:00 in a zone on a quarter hour, such as Nepal). It is active in
    production only; a preview's copy starts switched off. See its runs, or start one, in the
    dashboard under Observability, Schedules.
  - **Vercel cron** (`crons` in the same file) at `0 21 * * *`: once a day, a backstop.
  - **GitHub Actions** (`.github/workflows/reminders.yml`) at :05 and :35, the other backstop. It
    needs the repo Actions secret `CRON_SECRET`, with the same value as in Vercel, and fails
    loudly without it. It prints only the HTTP status, because Actions logs are public in this
    repo. Run it by hand from the Actions tab (Reminders, Run workflow).
- Vercel sends the header itself, for the schedule and the cron, when the project has
  `CRON_SECRET` set.
- **Never make GitHub the main trigger again.** From 2026-10-12 to 2026-12-21 it started 266 of
  about 3,384 scheduled runs, so a typical 9:30 reminder in Toronto went out 3.5 hours late, and
  the failure is silent: a run that never starts reports nothing. GitHub also runs schedules from
  the default branch only and turns them off in a public repo after 60 days without repo activity
  (it emails a warning first; re-enable from the Actions tab).
- The route accepts only that header. With the secret unset or empty, every request gets 401
  and logs `Reminder cron: CRON_SECRET is not set`, so a missing secret stops reminders loudly.
- **How a run works** (`lib/notifications.ts`; the date math is in `lib/reminderSchedule.ts`):
  - Each user doc has `timeZone`, the browser's IANA zone, and `nextReminderAt`, when the cron
    should look at the user next. Users without a valid `timeZone` get `America/Toronto`.
  - The client writes `timeZone` at sign-in when it is missing or has changed, and sets
    `nextReminderAt` to the server's now with it, and again when it saves notification settings
    or finishes onboarding, so the change applies at the next run.
  - The first run of each UTC day sets `nextReminderAt` to now on every user without one, because
    Firestore can't query a missing field. Two counts in one read-only transaction (all users, and
    users whose `nextReminderAt` is a timestamp; one read per 1,000 users each) decide first whether
    anyone lacks it; only then is every user doc read. Every user doc gets the field when it is
    created, so normally nobody does.
  - Every run reads only the users whose `nextReminderAt` has come, sends each one email that lists
    every reminder due (`reminderEmail` in `lib/emailTemplates.ts`), and moves `nextReminderAt` to
    their next 9:30, or about 20 minutes on while a failed send waits to retry. A user with
    reminders off is moved on too. Calling the route twice in a row sends nothing new.
  - **Throughput:** a run handles 10 due users at once (`USERS_AT_ONCE` in `lib/reminderCron.ts`),
    and sends each at most one email. For each user it lists the semesters, then reads, from every
    semester at once, only the assessments due in the range a reminder can come from
    (`reminderDueDates`: the reminder day is today or one of the 2 catch-up days) and only the
    fields a reminder uses. The run's emails share a pool of 3 Gmail connections
    (`createReminderMailer` in `lib/email.ts`), closed when the run ends. A run's time grows with
    the users due in it, not with the user count (measurements: "Baseline").
  - **A long run stops itself.** The route is cut off at 300 seconds, and a run cut off there saves no
    summary. So after 240 seconds (`STOP_AFTER_MS` in `lib/reminderCron.ts`) a run takes on no new
    users, finishes the ones it is on and saves a summary that says so. The users it didn't reach keep
    their `nextReminderAt`, so the next run picks them up.
  - **A broken Gmail login holds reminders, it doesn't lose them.** The login is checked once per
    run, before the first reminder is claimed, and not at all when there is nothing to send. If it
    fails, or a Gmail setting is missing, the run counts no tries and looks at the same users about
    20 minutes on, so their reminders go out once the login works, within the catch-up days below.
  - A reminder belongs to a target day, N calendar days before the due date. From 9:30 that day
    in the user's zone, runs send it until it has gone out, up to 2 days late, so a missed run
    catches up. Never for an assessment that is already due, needs review, is Missed, or is
    Submitted when the user opted out. "Due in N days" counts calendar days in the user's zone.
- **Gmail sends the reminders,** and caps an account at roughly 500 emails a day. That is enough for
  now. When a day's `sent` in `cronRuns` gets near the cap, move to an email provider.
- **Where a reminder goes:** to the user doc's `email` when it is the account's sign-in
  email or equals `verifiedEmail`, the address the student confirmed through the emailed link;
  otherwise to the sign-in email (looked up in Firebase Auth when a send is about to be claimed).
  A user with neither gets nothing. The link: `POST /api/notification-email/verify` emails it for
  the saved address (24 hours, at most one a minute and 5 a UTC day, the hash in
  `emailVerifications/{uid}`); `/confirm-email` POSTs `/api/notification-email/confirm` from a
  button. Links use `NEXT_PUBLIC_APP_URL`.
- **Addresses saved before confirm links existed count as confirmed:** a one-time step in the run sets
  `verifiedEmail` to each user's saved address (valid, and no `verifiedEmail` yet). The
  marker `migrations/d11-existing-addresses` records `startedAt`, `finishedAt`, `users` and
  `confirmed`; a marker without `finishedAt` means a run died during the step: delete it and the
  next run redoes it (users already confirmed are skipped).
  [#78](https://github.com/P541M/asetta/issues/78) removes the step.
- **Records:** one per reminder, `notifications/{uid}_{assessmentId}_{targetDay}`. A run claims all
  of a user's unsent reminders in one transaction (status `sending`, with `attempts` and
  `lastAttemptAt`) before sending, emails only those, then marks them all `sent` or `failed` (with
  the error message) in one batch. Only `sent` blocks a reminder for good, so overlapping runs can't
  both send one, and an assessment that comes due later the same day gets an email without the ones
  already sent. A failed email is retried by a later run at least 20 minutes on, up to 3 attempts
  for each reminder; a claim whose run died is taken over after 10 minutes. Older records keyed by
  day count (`{uid}_{assessmentId}_{days}`) are still in the collection; nothing reads or deletes
  them.
- **Run summary:** every run writes `cronRuns/{YYYY-MM-DD}`, keyed by the UTC day of the run.
  `runs`, `sent` and `failed` are that day's totals (`sent`, `failed` and `held` count emails, not
  the reminders in them); `sweptAt` is when that day's first run scheduled the users without a
  `nextReminderAt`; `lastRun` is the latest run (`startedAt`, `finishedAt`, `durationMs`,
  `scheduled` (users the day's sweep scheduled, or null after it), `users` (users whose
  `nextReminderAt` had come), `sent`, `failed`, `held` (waiting because the Gmail login failed),
  `userErrors`, `stoppedEarly` (true when the run ran out of time with users still to go),
  `usersLeft` (how many of `users` it didn't reach, 0 on a normal run), and `error`, the message that
  stopped the run, or null). Read it in the Firestore console; it outlives the 1-hour log window. No
  doc for a day means no run got past the secret check and reached Firestore that day: look in the
  logs for a 401 or a startup error (within the hour). The route also returns the summary as JSON.
- **Failures** go to `console.error` without email addresses: `Reminder cron: email login failed`
  (SMTP `code` and `responseCode`) or, with a Gmail setting missing, which one; `send failed`
  (uid, each assessment ID and attempt, the same codes), `could not process a user` (uid, error;
  that user's `nextReminderAt` isn't moved, so the next run tries again), `could not schedule new
  users` (the day's sweep; the run goes on for users who already have a `nextReminderAt`, and the
  next run sweeps again), `sent, but could not record it`, `could not save the run summary`, and
  `run failed`.
- **Never call the route locally with the real secret.** It reads production Firestore and sends
  real emails. QA production through the run summary (and the logs, within the hour); test
  locally against the emulators with a placeholder secret ("Testing on the emulators").

## Limits

- **Uploads:** each account can upload 20 files per UTC day. The count is
  `uploadUsage/{uid}_{YYYY-MM-DD}` (`files`, server-only). The upload route claims a request's
  files in a transaction, all or none, before any extraction, and refunds the files extraction
  never ran on (an unreadable PDF, or Gemini refusing for its own quota or rate limit). Over the
  limit it answers 429 with `quotaType: "user"`, and the app shows its limit dialog. To give a
  student their uploads back today, lower `files` or delete the doc in the Firestore console.
  Logged failure: `Upload: could not return unused files to the daily limit` (uid, error).
- **Files at once:** the upload route reads three files of a request at a time (`FILES_AT_ONCE` in
  `apps/web/src/lib/upload/constants.ts`). Each is one Gemini call, and Gemini's requests-per-minute
  limit covers the whole project, so every student shares it. Google's docs no longer give that limit
  per model: it is on the project's rate limit page in Google AI Studio. Check it before raising the
  number, because a file Gemini rate-limits gets nothing.
- **Contact form:** a hidden honeypot field, then 5 sends per IP per hour, held in the
  function instance's memory (`apps/landing/src/lib/rateLimit.ts`). A cold start or another
  instance starts from zero, so it slows one client in a loop; it is not a hard cap. The IP
  comes from `x-forwarded-for`, which Vercel sets to the client's address and doesn't let a
  client supply; anywhere else that header can be spoofed.

## Environment variables

Each app reads its own `.env.local` locally (copy its `.env.example`); production values live in the
matching Vercel project. Never commit real values. `npm run dev:local` needs none ("Testing on the
emulators"). A new platform variable goes in this table, in `apps/web/.env.example` and in
`apps/web/scripts/local-env.mjs`; a test fails if the last one misses it.

**Set for Production only:** `FIREBASE_SERVICE_ACCOUNT`, `EMAIL_APP_PASSWORD`, `GEMINI_API_KEY` and
`CRON_SECRET` (`asetta`), and `EMAIL_PASS` (`asetta-landing`). So uploads, emails, account deletion
and the contact form don't work in a preview; test the platform's on `npm run dev:local`. Keep a new
secret out of Preview too.

**`apps/web`** (Vercel project `asetta`):

| Variable                                   | Used by                                     | Notes                                                                                       |
| ------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`             | `lib/firebase.ts` (client SDK)              | Public by design.                                                                           |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`         | `lib/firebase.ts`                           |                                                                                             |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`          | `lib/firebase.ts`, `lib/firebase-admin.ts`  | Firebase project `asetta-me`.                                                               |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`      | `lib/firebase.ts`                           |                                                                                             |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `lib/firebase.ts`                           |                                                                                             |
| `NEXT_PUBLIC_FIREBASE_APP_ID`              | `lib/firebase.ts`                           |                                                                                             |
| `FIREBASE_SERVICE_ACCOUNT`                 | `lib/firebase-admin.ts`                     | The whole service account JSON on one line. Unset, the admin SDK uses default credentials. |
| `GEMINI_API_KEY`                           | `lib/upload/gemini.ts`                      | Syllabus extraction.                                                                        |
| `EMAIL_USER`                               | `lib/email.ts`                              | The Gmail account that sends reminders and welcome emails.                                  |
| `EMAIL_APP_PASSWORD`                       | `lib/email.ts`                              | A Gmail app password, not the account password.                                             |
| `CRON_SECRET`                              | `pages/api/cron/notifications.ts`           | See "Reminder cron". The repo's Actions secret `CRON_SECRET` holds the same value.          |
| `NEXT_PUBLIC_APP_URL`                      | `lib/emailTemplates.ts`, `pages/api/notification-email/verify.ts` | Links and the logo in emails, the confirm link included. Defaults to `https://asetta.me`. |

**`apps/landing`** (Vercel project `asetta-landing`):

| Variable                        | Used by                | Notes                                                                       |
| ------------------------------- | ---------------------- | --------------------------------------------------------------------------- |
| `EMAIL_USER`                    | `pages/api/contact.ts` | Gmail account for the contact form; mail goes to `CONTACT_EMAIL` in `lib/site.ts`. |
| `EMAIL_PASS`                    | `pages/api/contact.ts` | Gmail app password; web calls the same kind of value `EMAIL_APP_PASSWORD`. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `pages/_app.tsx`       | Optional. GA4 loads only when it is set.                                    |

- CI sets placeholder values for the six `NEXT_PUBLIC_FIREBASE_*` variables only
  (`.github/workflows/ci.yml`), because `next build` initializes the Firebase client SDK while
  prerendering. It never contacts Firebase during a build.
- The two apps' local `.env.local` files have held different Gmail accounts. Check which account
  each Vercel project uses before changing either.

### Your own Firebase project

`npm run dev:local` needs no project. To run the platform on a real one of your own
(`npm run dev:web`):

1. In the Firebase console, create a project with a web app and a Firestore database, and turn on
   Authentication with the Email/Password and Google providers.
2. Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in the web app's config and a
   service account key, which the API routes need. `GEMINI_API_KEY` and the Gmail account are
   optional: without a key, uploads use the regex fallback and find less, and without the account no
   email is sent.
3. Publish the rules to your project, or the app can't read or write its data:
   `npx -y firebase-tools@13.35.1 deploy --only firestore:rules --project <your project ID>` (run the
   same tool with `login` first). Always pass `--project`: `.firebaserc` names Asetta's own.

## Firestore rules

- `firestore.rules` at the repo root is the source; `firebase.json` and `.firebaserc` point the
  Firebase CLI at it and at project `asetta-me`.
- **The founder deploys rules**, from the repo root: `firebase deploy --only firestore:rules`.
  Agents can't: `.claude/settings.json` denies every deploy command and the destructive Firebase
  MCP tools.
- The live rules do what `firestore.rules` does (read on 2026-12-19: the same but for comments
  reworded since). After any deploy, check the console matches the file.
- **Deploy order when rules and app change together:** the app first, then the rules. Rules that
  refuse a write the old app still makes break it until the deploy lands (an old edit that
  also writes a field the new rules don't list, for example); a tab still open on the old bundle
  keeps failing until it reloads.
- **What the rules allow:** each client collection (the user doc, semesters, assessments,
  `coursePreferences`) lists the keys a client may write, with a type and a size cap for each. A
  create checks every key; an update checks only the keys it adds or changes, so a key an older
  app version left in a doc never blocks an edit; removing a key is always allowed. A new field
  the client writes needs a rules change and a case in the rules suite.
- `welcomeEmails/{uid}`, `cronRuns/{date}`, `notifications/{id}` (the reminder records),
  `emailVerifications/{uid}` (the confirm link for a notification address), `migrations/{id}`
  (the markers of one-time steps) and `uploadUsage/{uid}_{day}` (the daily upload count) are
  server-only: no rule matches them, so clients are denied. So is `verifiedEmail` on the user doc: it isn't in the
  user doc's list (a client may only remove it, which sends its reminders to the account email).
- **The rules suite:** `npm run test:rules` (from the root) starts the Firestore emulator with
  `npx -y firebase-tools@13.35.1 emulators:exec` and runs
  `apps/web/src/rules/firestore.rules.test.ts`, which loads `firestore.rules` into the emulator and
  replays every client write in the app plus writes the rules must refuse. Run it before every
  rules deploy; CI runs it on every pull request, and `npm test` leaves it out. Against an emulator that is already running,
  set `FIRESTORE_EMULATOR_HOST` and run `npx vitest run --config vitest.rules.config.ts` in
  `apps/web`. On Windows with Oracle's Java the emulator outlives `emulators:exec`, and the next run
  fails with "port taken": the `java` on the PATH is a launcher, and only it gets stopped. Stop the
  emulator with `curl -X POST http://127.0.0.1:8080/shutdown` (`dev:local` does this itself).
- Storage is unused and has no rules.

## Testing on the emulators

Use the Firebase Auth and Firestore emulators for anything signed in, never production data.

**`npm run dev:local`** (from the root) is the way in. It starts both emulators with
`firestore.rules`, adds a sample student (`apps/web/scripts/sample-student.mjs`, dates counted from
today), prints the login and runs the dev server against them. Ctrl+C stops everything, and the data
goes with it.

- **It can't reach production, whatever `.env.local` holds.** Next never replaces a variable that is
  already set, even to an empty string, so `apps/web/scripts/local-env.mjs` sets every one of them
  except `GEMINI_API_KEY` (with a key, uploads use Gemini; without one, the regex fallback). The
  Firebase project is a `demo-` one, which can't reach a real project.
- **The browser connects** through `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST` and
  `NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST` (`lib/firebase.ts`, `lib/firestore.ts`). A build drops that
  code, so a production build can't be pointed at the emulators this way (see "By hand").
- **Emails are printed** in the terminal, with working links (`lib/email.ts`); so are the Auth
  emulator's password reset links. "Continue with Google" opens the emulator's page of made-up
  accounts.
- **Reminders:** `curl -H "Authorization: Bearer local" http://localhost:3000/api/cron/notifications`.
  In development the route also takes `?now=<ISO instant>` and runs as of that moment, so a script
  can walk through each zone's 9:30.
- **Ports:** 3000, 9099 (Auth) and 8080 (Firestore), from `firebase.json`. `npm run test:rules` uses
  8080 too, so stop one before starting the other. On Windows the rules suite can leave its
  emulator running ([#66](https://github.com/P541M/asetta/issues/66)):
  `curl -X POST http://127.0.0.1:8080/shutdown` stops it.
- `npx` runs firebase-tools at a pinned version, because it isn't a dependency: 14 and later need the
  emulators' newer Java.

**By hand**, for what `dev:local` doesn't do (a production build on the emulators, data that outlives
the server, a second copy):

- `npx -y firebase-tools@13.35.1 emulators:start --only auth,firestore --project demo-asetta-<name>`
  from the root. For other ports, work in a folder under `node_modules/.cache/` with its own
  `firebase.json` and a copy of `firestore.rules`: the emulator refuses a rules file outside the
  folder it starts in, and one started before its rules file exists allows everything, with only a
  warning in its log.
- Give the app the variables `local-env.mjs` sets. `FIREBASE_AUTH_EMULATOR_HOST` and
  `FIRESTORE_EMULATOR_HOST` go together: emulator ID tokens are unsigned and pass only with the first,
  and the second keeps every server write off production. Set the `NEXT_PUBLIC_` ones before the
  build, which fixes their values: a build made for another project answers 401 to every token.
- A production build connects its browser side through a `__FIREBASE_DEFAULTS__` cookie, set on the
  server's origin before the app loads: web-safe base64 (no padding) of
  `{"emulatorHosts":{"auth":"127.0.0.1:9099","firestore":"127.0.0.1:8080"}}`. The page then shows a
  "Running in emulator mode" bar; type no credentials until it does. Delete the cookie afterwards.

**Seed** more with firebase-admin, which has no namespaced API since 14 (`admin.auth()` is not a
function): import `getAuth` and `getFirestore` from `firebase-admin/auth` and `/firestore`.

- Create the Auth user and its user doc together. A user without a doc makes `AuthContext` request
  the welcome email, and one without `hasCompletedOnboarding: true` lands on `/onboarding`.
- Seed each semester's doc, not just its assessments: a collection read skips a missing parent.
- The Auth emulator's `projects/{id}/accounts:update` with `Authorization: Bearer owner` sets
  `emailVerified`. Recreating the user signs the browser out.

**Force a refusal or a read error** by swapping the running emulator's rules:
`PUT http://127.0.0.1:8080/emulator/v1/projects/<project>:securityRules` with
`{"rules":{"files":[{"name":"firestore.rules","content":"..."}]}}`, then put the real ones back.

**Uploads** need a `localDate` form field (YYYY-MM-DD within a day of the UTC date) or the route
answers 400; the app's `postUploadForm` adds it. The browser pane can't pick local files: build the
PDF in the page, set the file input through a `DataTransfer`, and dispatch `change`. Point `TEMP` and
`TMP` at an empty folder to watch formidable's files; none should be left after a request.

**Firefox, WebKit (for Safari) and contrast.** Install `playwright-core` and `axe-core` in a folder
outside the repo; `playwright-core@1.52.0` drives the browsers already in `%LOCALAPPDATA%\ms-playwright`.
Sign in with the sample student and run axe's
`color-contrast` rule in the page on each tab, theme and color. WebKit reports a page error for every
Firestore connection a navigation cuts; those aren't the app's.

**Counting reads.**

- The browser's: use a production build (development's StrictMode runs effects twice) and the
  emulator's rule-coverage report,
  `GET http://127.0.0.1:8080/emulator/v1/projects/<project>:ruleCoverage`, which counts how often
  each rule line ran. Put the doc's `get` on a line of its own in a scratch copy of the rules; the
  change across one page load is that load's reads. A change pushed to an open listener re-checks the
  rules several times, so measure loads where nothing changes.
- The server's (the cron, any admin SDK code): rules never run for the admin SDK. Preload a counter
  into the server with `NODE_OPTIONS=--require`. The emulator slows down as its data grows, so compare
  builds interleaved on a freshly started one, and trust the read counts over its times.

**Emails:** `/api/dev/email-preview` on `npm run dev:web` (404 outside development). Real test sends
go to the founder's own address only, with the founder's approval.

## Marketing screenshots

The marketing site shows the platform as it is (`apps/landing/public/images/product/`), so retake
the captures when the platform's screens change. They come from the dev build on the emulators
("Testing on the emulators"), never production.

- **Seed one sample student** with the admin SDK: a user doc named "Maya" (onboarded, reminders
  on), a "Fall 2026" semester and an empty "Winter 2027", and five courses with their colors and
  targets (BIOL 1090, CIS 2750, ECON 1050, PSYC 1000, MATH 1160), about 30 assessments across
  September to December with marks on the ones before mid-October, one overdue, and a note on two
  midterms. Made-up data only; the site labels it a sample term.
- **Capture with Playwright** (`playwright-core` outside the repo, as above):
  `timezoneId: "America/Toronto"`, `locale: "en-US"`, `localStorage` `theme` and
  `sidebarCoursesOpen: true` set by an init script, sign in, then `page.clock.setFixedTime` to a
  mid-October Monday (2026-10-19, 10:30) so the week ahead is full. Hide `nextjs-portal`. Desktop:
  1440 x 1000 at `deviceScaleFactor: 2` (Overview, a course page, the calendar, the assessments, the
  Add tab, the courses, and the Overview and course page in dark). Phone: 390 x 844 at 3,
  `isMobile` (Overview, course page, calendar).
- Keep the file names in `ProductShot`'s `SHOTS`; a new capture with a new size updates its entry.
- **The link preview** (`public/og.png`, 1200 x 630): render it from the running marketing site, so
  it uses the site's own font and the Overview capture; the headline is the tagline.

## Impeccable (design skill)

- **What:** the `impeccable` skill (github.com/pbakaus/impeccable, Apache-2.0), vendored in
  `.claude/skills/impeccable` at commit `df3a4abe7d0840d5f60324812c432e00b66a4e75` (skill 0.1.18,
  `scripts/VERSION`), with its `LICENSE` and `NOTICE.md`. Only the skill folder: no hook, no
  subagents, no plugin. It reads product context from the root `PRODUCT.md`; it writes working
  files to `.impeccable/` (gitignored).
- **Engine:** the first run of `scripts/impeccable` downloads a native binary from the project's
  GitHub releases into `~/.impeccable/bin/`, checked against `scripts/engine-checksums.txt`. On
  Windows run it with `sh` from Git Bash (or `impeccable.cmd`); `.gitattributes` keeps `.cmd`
  files CRLF, which cmd needs for `goto`.
- **Telemetry:** only when a new design starts (which visual directions were shown and picked).
  Run with `DO_NOT_TRACK=1`, or `impeccable telemetry off`.
- **Detector:** `sh .claude/skills/impeccable/scripts/impeccable detect --json <dir|url>` from the
  app's folder. Source scans find little in Tailwind markup; scan rendered pages: a URL with
  `--viewport 375x812` for public pages, and `--cdp <port>` against a signed-in Chromium started
  with `--remote-debugging-port` for the platform.
- **`check:copy`** skips the folder (`VENDORED` in `scripts/check-copy.mjs`): its text has em
  dashes, and edits would be lost on the next update.
- **Update:** copy `.claude/skills/impeccable/` from a newer commit of the repo (the folder of the
  same name there), keep `LICENSE` and `NOTICE.md`, record the commit here, and run `check:copy`.

## Dependencies and `npm audit`

**Audit policy:**

- Measure with `npm audit --omit=dev` from the repo root (production dependencies) and record
  the numbers under "Baseline".
- Fix with `npm audit fix`, never `--force`. A major upgrade is its own pull request,
  smoke-tested ([#74](https://github.com/P541M/asetta/issues/74) lists the ones to do).
- Every high that stays gets a written reason here. Today's:
  - `@grpc/grpc-js` 1.9.16, under the firebase client SDK (GHSA-m9gg-hp2v-232j; npm counts it four
    times). It is about a gRPC server trusting client certificates. Asetta runs no gRPC server, and the
    browser talks to Firestore over WebChannel. Clears with firebase 13.5.
  - `postcss` 8.4.31, which web's Next 15 pins exactly (GHSA-r28c-9q8g-f849, GHSA-6g55-p6wh-862q).
    Both read files through a `sourceMappingURL` in the CSS being compiled, and a build compiles only
    our own CSS. Clears with Next 16.
  - The lower alerts still open are on the same two packages and clear with them.
- Dependabot's list is `gh api "repos/P541M/asetta/dependabot/alerts?per_page=100"`. It counts each
  advisory once per manifest, so its total is higher than npm's; an alert closes when the fixed
  lockfile reaches `main`.
- CI has no audit step yet: it would fail until those two are gone
  ([#74](https://github.com/P541M/asetta/issues/74)).

**npm workspaces (npm 10.9):**

- One lockfile, at the root. Add a dependency with `npm install <pkg> -w apps/web` (or
  `-w apps/landing`); never create a per-app lockfile.
- After pulling a commit that touches any `package.json`, run `npm install`.
- Workspace-scoped updates misbehave:
  - `npm update -w apps/landing` updates *every* workspace, not just the landing.
  - `npm update <names> -w apps/landing` updates the root copies of those names (web's) and
    leaves the landing's alone.
  - `npm install <pkg>@<range> -w <app>` can save the new range in `package.json` but leave the
    old version in the lockfile, an invalid tree that a later `npm install` won't repair.
  - What works: name the version, `npm install <pkg>@<range> -w <app>`, then check
    `npm ls --all`. If the lockfile is stuck, delete that package's entries from
    `package-lock.json` and its folder under `node_modules`, then `npm install`.
  - The same happens after editing a range in `package.json` by hand, and `npm install` still says
    "up to date". Deleting the entries in a scratch folder that holds only the three `package.json`
    files and the lockfile, running `npm install --package-lock-only` there and copying the lockfile
    back avoids touching `node_modules`.
  - `npm audit fix` stops with `ERESOLVE` when a fix for `next` is outside its range. Move the Next
    pins first, then run it.
  - `npm install <pkg> -w <app>` with no `node_modules` installs that app's packages only. Run
    `npm ci` afterwards.
  - An update that moves a whole chain can place the new packages around the old ones before it
    removes those, and leave two copies of each (firebase-admin 14.7 got two `google-gax`). Compare
    the lockfile's entries before and after. To fix it, take the old lockfile, delete the entries the
    update removed, and run `npm install --package-lock-only` in a scratch folder as above.
- Check the tree with `npm ls --all`. Plain `npm ls` checks top-level dependencies only and
  reports an invalid nested package as valid.
- npm 10.9 crashes with `Cannot read properties of null (reading 'edgesOut')` when peer
  dependencies form a loop (Vite 8 and `vitest`, see "Pins to know"), and on
  `npm install vitest@<version> -w apps/web` even with Vite 6: change the range by hand and delete the
  `vitest` and `@vitest/*` lockfile entries instead. `npm install --dry-run`
  reproduces it without touching anything, and the debug log's `placeDep` lines show which
  package pulled the loop in.
- Deleting a nested package folder by hand can leave a stale shim in `node_modules/.bin`
  (for example `apps/landing/node_modules/.bin/next` failing with "Cannot find module"). Delete
  the shim too. A fresh `npm ci` never has it.
- Hoisting is not stable across upgrades: today the landing's `next` and `postcss` sit at the
  root and web's `next` is nested in `apps/web/node_modules`. Both apps must share one
  `react`/`react-dom` (and `@types/react`) version, because hoisted packages resolve React from
  the root.

**Pins to know** (the upgrades that would lift some of them are in [#74](https://github.com/P541M/asetta/issues/74)):

- Web `next` and `eslint-config-next` are exact pins (`15.5.31`). Move them together.
- The landing's `next`, `eslint-config-next` and `@next/third-parties` are `^16.5.3`. Move them
  together. Next 16.4.0 and 16.4.1 break Pages Router dev under Turbopack (vercel/next.js#99789).
- The root `package.json` overrides `jose` to `^5`. `jwks-rsa` 4 (under firebase-admin) asks for
  jose 6, which is ESM only and loads through Node's `require(esm)`. Where that is off, every route
  that uses `firebase-admin/auth` crashes at module load (`ERR_REQUIRE_ESM`), as the upload route
  once did. A local `next start` passes with jose 6, so it proves nothing: drop the override only
  after a Vercel deployment without it answers 401, not 500, from `/api/upload`.
- `@firebase/database-types` (under firebase-admin) is held at 1.0.22 by the lockfile alone: 1.0.23
  brings in `@firebase/util` 1.15.4, which asks for Node 24.12, and we run 22. If an update moves it,
  npm prints an `EBADENGINE` warning. The package holds only types, so nothing breaks at runtime.
- `google-auth-library` 11 logs two warnings when a server instance starts with a service account
  ("The `credentials` option is deprecated", "The `fromJSON` method is deprecated"). They come from
  inside firebase-admin and Google's own packages, not from our code, and are harmless.
- The root `package.json` overrides `vite` to `^6.4.4`. Only Vitest uses Vite; neither app does.
  Vitest 4.1 accepts Vite 6 to 8, but npm 10.9 crashes resolving Vite 8: its optional
  `@vitejs/devtools` peer brings in `@vitejs/devtools-vitest`, which peers back on `vitest`. Vite 7
  and 8 also want `@types/node` `^20.19`, and npm then hoists a `@types/node` 26 to the root
  above web's 20.17. Revisit with web's `@types/node` move.
- Web's `vitest` is `^4.1.12`, not 5: Vitest 5 declares `@types/node` `^22 || >=24` as a peer and
  web is on `^20`.
- `next lint` is deprecated in Next 15.5 and removed in 16; the codemod to the ESLint CLI is part
  of web's Next 16 move. The landing already lints with `eslint .`.
- Next 16's `next dev` writes an `AGENTS.md` into the app unless `next.config.ts` sets both
  `agentRules: false` and, since 16.5, `experimental.agentUpgrade: false` (which also stops a dev
  server or build that an agent runs from halting on an upgrade notice). The landing sets both;
  web needs the same after its Next 16 move. The repo's agent rules are the root `CLAUDE.md`,
  with a root `AGENTS.md` pointing there.

## Baseline

The latest numbers to compare a change against. Update the ones a change moves.

- **Page sizes** (`npm run build`, `apps/web`, Next 15.5.31, 2026-12-21): First Load JS shared by every
  page 157 kB; `/login` 167 kB, `/register` 168, `/reset-password` 166, `/confirm-email` 163, `/404`
  158, `/dashboard` 146, `/dashboard/*` and `/dashboard/[semester]/*` 276 (the Overview's route
  included), `/settings` 280, `/onboarding` 271. A dashboard fetches the other tabs after first paint
  and the semester drag list when its menu opens.
- **Tests** (2026-12-21): 48 suites, 1,235 tests in each of the two time zones (2,470 in all). The rules
  suite has 47 cases.
- **`npm audit --omit=dev`** (2026-12-21): 6 vulnerabilities (5 high, 1 moderate), and the same 6 with
  dev dependencies. Dependabot: 6 open alerts (3 high, 2 medium, 1 low). "Dependencies and `npm audit`"
  says why each stays.
- **An upload of 10 files** (the emulators, with a stand-in for Gemini that waits 6 seconds a file; real
  Gemini not timed): 24.8 seconds. The route is stopped at 300 seconds.
- **A reminder run** (made-up users on the emulators, 25 ms added to each Firestore call for the network,
  Gmail's time not included). The route is stopped at 300 seconds.
  - A day's first run with nobody due reads 4 docs at 10 to 500 users, and 6 at 2,000.
  - 300 of 500 users due: 13.3 seconds, 3,514 reads. 1,200 of 2,000 due: 70.7 seconds, 14,051 reads.
  - The same 60 users due cost 700 reads whether there are 100, 500 or 2,000 users.
- **Firestore reads in the browser** (the emulator's rule coverage): a dashboard load reads the user doc
  once and writes nothing; a day's first load also writes `lastLogin` once. "Counting reads" under
  "Testing on the emulators" says how to measure both kinds.

## The Windows dev machine

- **One dev server per folder.** A second `next dev` or a `next build` in `apps/web` writes to the same
  `.next` as the one already running, which then fails with "Firebase App named '[DEFAULT]' already
  exists" until it is restarted. Check ports 3000 and 3001 first. If the founder's server is up, test
  from a copy: mirror `apps/web` to `apps/web-check` without `.next`, `.env.local` and its own
  `package.json` (a second workspace with that name breaks npm), keep `node_modules` whole, and run
  `node node_modules/next/dist/bin/next dev --turbopack -p 3010` there. Delete the folder afterwards.

- **Stop every dev server before any `npm install`, `node_modules` operation or build.** File
  locks cause EPERM failures. Check with `Get-Process node`, and tell a dev server from the
  editor's and MCP servers' node processes by its command line.
- Stopping a background dev server or emulator can leave its node or java children running; kill
  them by PID (`taskkill /PID <pid> /T /F`).
- If C: fills up again, npm and the emulators fail with ENOSPC. The fallback: point
  `npm_config_cache`, `TEMP` and `TMP` (and `JAVA_TOOL_OPTIONS=-Djava.io.tmpdir=<dir>` for the
  emulators) at folders under `node_modules/.cache/` in the repo. When C: is completely full,
  every `npm run` and `npx` command needs this, not only installs. C: had 13 GB free on 2026-12-19
  (33 GB on 2026-10-11).
- `taskkill /PID <pid> /T /F` from Git Bash fails with "not found" (the shell rewrites the `/`
  flags); run it through `powershell -NoProfile -Command "taskkill /PID <pid> /T /F"`.
- Line endings: the root `.gitattributes` (`* text=auto eol=lf`) checks every text file out with
  LF even though this machine has `core.autocrlf=true`, so `npm run format:check` passes locally
  as it does on CI. It also lists the binary types (images, fonts, video, PDF); give any new
  binary type a `binary` line there.
- Next 16 keeps a versioned Turbopack dev cache in `apps/landing/.next/dev`; deleting it is safe.
- Node and npm (2026-12-19): the machine runs Node 22.23 and npm 10.9 through nvm4w, the version
  `engines` and CI use, and Java 22 for the emulators.
- **Turbopack can keep serving an old stylesheet** after a large change to `globals.css`: classes
  exist in the markup with no rule behind them. Restart `npm run dev:web`.
- A hidden browser pane barely renders: a page can sit on "Loading..." until something asks for
  pixels (a screenshot does), and animation frames stretch to as much as a second, so a fade is caught
  halfway and anything timed by a frame reads as slow.
- Git Bash doesn't pass `TZ` through to Node (`TZ=UTC node ...` still runs in the host zone). Set
  it from PowerShell (`$env:TZ = "UTC"`) to run something under another zone. The Vitest config
  doesn't depend on this: Node applies `process.env.TZ` when it is assigned at runtime.
