# Asetta Engineering & Design Standards

**This file is the single source of truth for code norms and UI styling/theming on the main
platform.** Read Part 1 before writing or reviewing any code, and Part 2 before changing or reviewing
anything a student sees (a screen, its copy, an email). If a change conflicts with this file, either
the change is wrong or this file must be updated in the same change; never let them drift.
It holds current rules only; history lives in git, closed issues and pull requests. The verification
loop and the writing rules are in the root `CLAUDE.md`.

---

## Part 1: Code standards

All new code follows these.

### Architecture & file layout

- **Pages are thin.** Files in `src/pages/` wire routing to components; they contain no business
  logic beyond auth/redirect glue.
- **Components own markup, hooks own data.** Firestore reads/writes live in `src/hooks/` (client)
  or `src/lib/` (server/API); components receive data and callbacks.
- **One responsibility per file; ~300 lines is the smell threshold.** When a component grows past
  it, split into a folder: `ComponentName.tsx` stays the public coordinator, subparts live in a
  same-named folder (see `tables/assessments/`, `assessment/semester-tabs/`,
  `assessment/grade-calculator/`, `components/auth/`).
- **The user doc is read once, live.** `hooks/useUserDoc.ts` keeps one `onSnapshot` on
  `users/{uid}` for the session (`hooks/userDocListener.ts`, which it loads on sign-in; see the
  next rule), and `AuthContext` derives the profile, display preferences, notification settings,
  onboarding status and the choices onboarding starts from (`onboardingChoices`): read them from
  `useAuth()`, never with a `getDoc` of your own. A page that routes by the doc waits for
  `loading` to end and then reads `onboardingStatus` (the sign-in pages through
  `hooks/useRedirectAfterAuth.ts`); a doc that couldn't be read has no status and goes to the
  dashboard, whose error screen shows it, never to onboarding. A form that starts from the doc
  holds only the user's edits and lays them over the live values (`utils/formEdits.ts`:
  onboarding's `userData`, Settings' typed fields), so nothing waits on a read
  of its own. Writes to the doc are plain functions in `hooks/userDocWrites.ts`. The sign-in
  writes run on the server's first answer: the doc is created only when the server says it is
  missing (an offline cache can't, or the app would write a new doc over the real one),
  `lastLogin` at most once per local day, and the zone when it is missing or has changed.
- **`_app` ships Firebase Auth, never Firestore.** `lib/firebase.ts` holds the app and
  Auth; `db` lives in `lib/firestore.ts`, which nothing in `_app`'s import graph (`AuthContext`,
  `useUserDoc`, what they import) may import statically. Firestore code those files need loads
  with `import()` when it runs, as the user-doc listener does on sign-in. So does a page that
  reads Firestore only once the user doc is in (`/dashboard`'s first-semester lookup,
  `hooks/firstSemester.ts`). Lazy-load a module of your
  own with named imports, never `import("firebase/firestore")` itself: the namespace stops
  webpack from tree-shaking Firestore, which added 30 kB to every page that uses it. After
  changing what `_app` or a page imports, compare `npm run build`'s First Load JS with
  "Baseline" in `docs/ops.md`.
- **The dashboard's assessments come from one live listener** (`useSemesterAssessments`,
  passed down as `DashboardData`). Tabs derive their views from it; no tab reads assessments
  with `getDocs` or refreshes another tab by hand. Listing docs in order to write them (course
  rename, semester delete) is the only exception.
- **Each dashboard tab is its own chunk** (`next/dynamic` in
  `components/pages/UnifiedDashboardPage.tsx`, the tabs in `components/pages/dashboard-tabs/`),
  so a dashboard page loads only the chrome up front. The open tab's chunk is fetched at mount,
  while auth and the data load; the other tabs render hidden once the data is in, which fetches
  theirs, and they stay mounted. A tab still loading shows `ui/ChunkLoading`: nothing for 200 ms,
  then the spinner, or the error with "Try again". Heavy UI behind a click (the notes editor,
  Manage semesters' drag list, fetched when the semester menu opens) is a `next/dynamic` part of
  its surface too, and so is onboarding's upload step (the upload form and the color picker),
  fetched when onboarding opens.
- **No writes on read.** Viewing something never creates or updates a doc; a missing value falls
  back to its default when read (course preferences, course colors).
- **User text never goes into a Firestore path as is.** A "/" adds path segments: one makes `doc()`
  throw, two land on a nested path no rule matches. A course's `coursePreferences` doc is reached
  only through `getCoursePreferencesDocRef`, whose ID is `coursePreferencesDocId`
  (`utils/courseName.ts`): the name itself when Firestore takes it as one ID and it doesn't start
  with `%` (so every doc written before this scheme keeps its ID), otherwise `%` plus the name with
  `%` written as `%25` and `/` as `%2F`. Turn a listed doc's ID back into the name with
  `courseNameFromPreferencesDocId`. Course names may hold any character.
- **Every client write passes the Firestore rules' allow-list** (`firestore.rules`): each
  collection lists the keys a client may write, with a type and a size cap. A new field the
  client writes needs a rules change and a case in `src/rules/firestore.rules.test.ts`
  (`npm run test:rules`), and the rules deploy after the app (`docs/ops.md`). Write only the
  fields you mean to change, never a whole object read back from Firestore (it can
  carry keys that aren't fields, such as the doc's own `id`).
- **A failed load shows an error state, never a spinner that waits forever.** A page that needs
  the user doc returns `ui/LoadErrorScreen` on `userDocError` (the dashboard layout, Settings,
  onboarding). It stays out of `_app`, where its UI imports would land in every page's shared
  bundle. Code that fails to load counts as a failed load: the user-doc listener's chunk ends in
  the same screen (and loads again when the browser comes back online), and a dashboard tab or
  the semester list shows an error with "Try again" (`next/dynamic`'s `retry`).
- **Pure logic goes in `src/utils/`** as typed, testable functions (see `gradeCalculations.ts`).
  Shared constants go in `src/constants/` (see `isCompletedStatus`; never re-inline
  `["Submitted", "Missed"]`).
- **Shared visuals**: icons come from `lucide-react`;
  full-screen loading uses `LoadingScreen`; auth-page chrome uses `components/auth/*`.

### Conventions

- TypeScript strict; no `any` in new code (parsed JSON at API boundaries is the one exception,
  validated immediately).
- Prettier (printWidth 100) is enforced: `npm run format -w apps/web` writes fixes. ESLint must
  stay at zero warnings.
- `console.error`/`console.warn` for real failures only; dev-only logging via `utils/devLog.ts`;
  no informational `console.log`.
- No dead code: unused exports, unreachable branches, and "just in case" props get deleted, not
  commented out. (Deliberate exception: `src/pages/index.tsx` is kept as a redirect safety net.)
- Default a stored or chosen boolean with `??`, never `||` toward `true`: `false || true` is
  `true`, which would save switched-off reminders as on.
- Page titles are `{Page} | Asetta` in sentence case, as on the marketing site; `_app.tsx`'s default
  is `Asetta | ` and the tagline. A `<title>` holds one string, never text beside an expression.
- Comments explain constraints the code can't express (see the adjust-state-during-render note in
  `components/layout/Sidebar.tsx`), never narrate what the next line does.

### Dates and extracted assessments

- **Due dates are local calendar days**: day counts come from `getDaysUntil`
  (`utils/dateUtils.ts`), which counts calendar days in the viewer's timezone (due tomorrow is
  "Due tomorrow" at any hour) and goes negative once the due moment passes. Stored
  `dueDate`/`dueTime` pairs are parsed only via `parseLocalDateTime`, never
  `new Date("YYYY-MM-DD")` (UTC midnight, the wrong local day for most users) or
  `` new Date(`${date}T${time}`) `` (Safari's strict parser rejects unpadded times). The one
  exception is the ICS export (`utils/icsGenerator.ts`): it writes floating wall-clock time, so
  it does its date math in UTC, where no DST gap can shift it. On the server, which has no
  viewer, a stored date and time become an instant only in `lib/reminderSchedule.ts`, in the
  user's stored `timeZone`; it is the only module that imports the time zone library
  (`@date-fns/tz`). Anything
  that renders time-relative text reads the clock from `hooks/useNow` (ticks each minute and on
  tab wake), so labels on a page left open overnight stay true.
- **Extracted assessments are stored only through `normalizeExtractedAssessment`**
  (`lib/upload/normalize.ts`), for Gemini and the regex fallback alike: a real calendar
  `dueDate`, a padded 24-hour `dueTime`, a weight from 0 to 100, trimmed and capped names. An
  assessment without a usable date (unreadable, impossible, a day and month that could swap, or a
  day that could be a label's number, as in "Lab 3 Dec 2026") is kept with `needsReview: true`,
  dated the uploader's local today (the upload form sends it; the server never uses its own UTC
  day). A flagged row shows "Check the due date" (`NEEDS_REVIEW_LABEL` in `utils/urgency.ts`) in
  place of the urgency label, is never a course's next deadline and gets no reminder; saving the
  row's edit clears the flag.

### API routes and server code

- **Authenticate before reading the body.** Verify the `Authorization: Bearer <ID token>` with
  firebase-admin first, so an unauthenticated request never gets parsed or written to disk.
  Act only on the identity in the token (its uid and email), never on a uid or email address
  from the body.
- **Validate every input** at the boundary: method, types, lengths, and path-segment safety for
  anything used in a Firestore path (no `/`). Reject with a 4xx and a short message.
- **Server-only state is written with the admin SDK** into collections no client rule matches
  (e.g. `welcomeEmails/{uid}`, `cronRuns/{date}`, `emailVerifications/{uid}`,
  `uploadUsage/{uid}_{day}`), or into a user-doc
  field the rules leave out of the client's list (`verifiedEmail`). Client-writable fields on the
  user doc are never trusted as a server guard.
- **Everything stored for a uid is deleted with the account** (`lib/accountDeletion.ts`): the user
  doc's tree, the docs whose ID is the uid (`singleAccountDocPaths`) and those whose ID starts with
  `{uid}_` (`UID_PREFIXED_COLLECTIONS`). A new collection keyed by the uid joins one of those lists
  in the same change, or deleted accounts leave it behind. Key such docs by the uid, or by `{uid}_`
  and more; never by a value the deletion can't find from the uid. The route
  (`pages/api/account/delete.ts`) refuses a sign-in older than 5 minutes (`isRecentSignIn`) and deletes
  the data first and the sign-in last, so a failure part way leaves an account that can try again.
- **Email goes only to an address its owner proved**: reminders use the chosen `email` only
  when it is the account's own or equals `verifiedEmail` (`utils/notificationEmail.ts`), else the
  account email. Addresses saved before the confirm link existed count as confirmed (set once by
  the cron). A link in an email that changes state opens a page whose button POSTs; the GET
  changes nothing, because mail scanners fetch links. Its token is random, stored only as a hash,
  expires, works once, and its sends are capped (`lib/emailVerification.ts`).
- **A costly shared resource gets a per-account cap** (20 uploads a day, for the shared Gemini
  quota): claim the request's whole share in a transaction before the costly call, so
  overlapping requests can't both pass; refund what the call never ran on; answer 429 with
  `quotaType: "user"` and a `retryAfter` (`lib/upload/quota.ts`).
- **Log real failures with `console.error`** (no email addresses or other personal data in
  logs; uids and error codes are fine). `devLog`/`devError` print in development only, so they
  never carry a production failure.
- **Escape every user value in email HTML** with `utils/escapeHtml.ts` (see "Email" in Part 2).
- Secrets come from env vars only (the matrix is in `docs/ops.md`); a route whose secret is unset
  fails closed and logs that it is unset (see `pages/api/cron/notifications.ts`).
- **Read an uploaded PDF's text only through `lib/upload/pdfText.ts`**: it hands
  pdf-parse a `Uint8Array` copy, because pdf-parse's pdf.js misreads a Node `Buffer` and reads a
  pooled slice (what `fs.readFileSync` returns for a small file) from the start of the shared
  memory, so a file could parse as another file's bytes.
- **Delete what the request wrote to disk** in a `finally`, on success and failure alike
  (formidable's temp files in `pages/api/upload.ts`).
- **A scheduled job records each run** in Firestore (the reminder cron's `cronRuns/{date}`),
  because Vercel Hobby keeps logs for 1 hour. A failed side effect is recorded as failed and
  retried, never marked done.
- **A job is safe to run twice and to overlap with itself**: claim each side effect atomically
  before doing it (a transaction, or `create()` as in `welcomeEmails`), record the outcome, and
  cap the retries. The reminder cron's guard is its server-only `notifications/{id}` records
  (`lib/reminderCron.ts`); `nextReminderAt` and `timeZone` on the user doc are client-writable
  scheduling hints, never a guard.
- **A scheduled job's cost follows the work that is due, not the user count**: query only
  what is due (`nextReminderAt`, the `reminderDueDates` range) and only the fields the job uses
  (`select`); put a full scan behind a `count()` that says it is needed; handle independent users
  a few at a time (`mapWithConcurrency` in `utils/async.ts`), never all at once or one by one;
  share connections and checks across the run (`createReminderMailer` in `lib/email.ts`).

### Testing

- **Vitest, in `apps/web` only**, in the node environment (`apps/web/vitest.config.ts`). `npm test`
  from the root runs every suite; it is part of the verification loop and of CI.
- **What gets tests:** pure logic in `utils/`, `constants/` and the pure parts of `lib/`. Logic
  that lives in a component or next to Firestore calls is extracted into a pure function first,
  then tested. The local setup's `scripts/` have tests too. There are no component or network tests yet.
- **The Firestore rules have an emulator suite**, `src/rules/firestore.rules.test.ts`, run by
  `npm run test:rules` (its own `vitest.rules.config.ts`; `npm test` leaves it out because it
  needs the emulator). Each case copies a write the app makes, with a comment naming where it
  lives, so change both together; add a deny case for anything the rules must refuse.
- **Files:** `<module>.test.ts` next to the module (`utils/dateUtils.test.ts`), never under
  `src/pages/` (every file there becomes a route). Shared fixtures live in `src/test/` and are
  imported through the alias (`@/test/assessments`).
- **Every suite runs in two time zones**, `America/Toronto` and `Asia/Kolkata` (the config's
  `projects` set `TZ`), so a test must pass in both. Build dates with the local constructor
  (`new Date(2026, 2, 8, 9, 30)`), never UTC strings, and leave zone-specific offsets to the zone
  checks at the top of `utils/dateUtils.test.ts`. A function that takes the zone as a parameter
  (`lib/reminderSchedule.ts`) is the exception: it is tested with absolute instants
  (`Date.UTC(...)`), the same moment in both runs, across zones of its own (Auckland, UTC).
- **"Now" is never the real clock**: use `vi.useFakeTimers()` with `vi.setSystemTime()`, or the
  function's `now` parameter. Day counts get cases on both 2026 DST weekends (Mar 8 and Nov 1).
- **Known bugs are `it.fails`**: assert the correct result and name the open GitHub issue
  (`it.fails("#<n>: ...")`). Use `it.todo("#<n>: ...")` when the fix lives outside the function
  under test or isn't designed yet. Only `it.fails` and `it.todo` names carry an issue number, the
  open issue's; no other `it` or `describe` name does. The fix turns the `it.fails` (or `it.todo`)
  into a plain `it` named for the behavior and drops the number. Vitest fails
  an `it.fails` that starts passing, so it can't be left behind. An `it.fails` also passes when the
  test throws for an unrelated reason, so run a new one once as a plain `it` and check it fails on
  its assertion. Never assert a known bug as correct behavior.
- **A logic fix starts with a failing test.**
- **Assert user-facing copy loosely** (`toContain` on its key words), so a copy edit doesn't break
  a logic test; assert values, dates and thresholds exactly.

### Verification

Every task runs the verification loop in the root `CLAUDE.md` before it is called done.

---

## Part 2: UI system (shadcn/ui on Tailwind v4)

Every screen is built on **shadcn/ui** primitives on **Tailwind CSS v4**, styled only with the
semantic tokens below. There is no legacy styling left to preserve.

### Tailwind v4 conventions

- There is **no `tailwind.config.ts`**: all theme configuration lives in
  `src/styles/globals.css` (`@theme`, `@theme inline`, `@utility`, `@custom-variant`).
- Class-based dark mode is wired via `@custom-variant dark (&:is(.dark *))`. Do not remove it:
  without it v4 falls back to system-preference and the toggle silently breaks.
- Standalone CSS files that use `@apply` must start with `@reference "./globals.css";`
  (see `rich-text-editor.css`).
- v4 renamed some utilities (`shadow-sm`→`shadow-xs` era names, `rounded`→`rounded-sm`,
  `outline-none`→`outline-hidden`); write the v4 names.
- v4 borders default to `currentColor`: always state the border color explicitly
  (`border-border`).
- **Clickable always shows the pointer cursor.** v4's preflight stopped setting
  `cursor: pointer` on buttons; `globals.css` restores it for `button:not(:disabled)` and
  `[role="button"]:not(:disabled)`, and `DropdownMenuItem` is `cursor-pointer`. Don't add
  per-element `cursor-pointer` to buttons/role-button elements (the base rule covers them);
  clickable non-button elements (e.g. calendar day cells) state it explicitly.

### Surface language

The "premium minimal" rules, adopted from the landing design system **directionally, not
verbatim**. The landing sells; the platform is a daily tool. When they conflict, the platform
chooses calm cohesion over marketing flourish (founder decision: for example, no entrance
animations here). These rules
are what make Asetta look like Asetta and not a default shadcn app:

- **No decorative borders.** Surfaces separate by *tone shift* (`background` vs `secondary` vs
  `card`), never by hairlines. `--border` exists for true structural rules only (table row
  dividers, typographic rules).
- **Inputs are filled, not outlined**: resting on the `--input` tonal fill, borderless; focus
  lifts to `card` with a 1px neutral ring. Never add borders back to form fields. Exception
  (founder call): large writing canvases (the notes rich-text editor) sit on `bg-card` with
  **no** focus ring, because a persistent ring around a writing surface reads as noise.
- **Buttons are flat fills**: `default` (the student's color, hover darkens via `--primary-hover`),
  `secondary` (tonal, hover deepens via `--accent`), `ghost`, `link`, `destructive`.
  **There is no `outline` variant**: boxed/bordered buttons don't exist in this language; pair
  one primary CTA with a ghost/secondary, never two boxed buttons.
- **No gradients, glows, badges-as-decoration, or fixed-dark sections.** Brand surfaces (e.g. the
  auth panel) are tonal bands that follow the active theme.
- **Headings are solid `foreground`**, with no colored or highlighted words. The app's color
  (`primary`) appears only on primary buttons, links, what is selected (the open tab, a menu's
  current item), switches and checkboxes that are on, progress, the avatar, and today's date in the
  calendar (a solid circle with `text-primary-foreground`, plus a "Today" label where the cell is
  wide enough, so today never depends on color alone). The logo is always amber.
- **Shadows**: `shadow-soft` for elevated cards/panels; nothing heavier without a reason.
- **Copy**: sentence case, quiet voice; the writing rules in the root `CLAUDE.md` apply.

### Forms & auth patterns

- **Every field declares `autoComplete`** (`email`, `current-password`, `new-password`, ...) so
  password managers and autofill work; the first field of a single-purpose page gets `autoFocus`.
- **Password fields use `PasswordInput`** (`ui/password-input.tsx`); the show/hide toggle is
  standard. **No confirm-password fields**: visibility replaces confirmation.
- **Users never see raw error codes.** All auth failures route through
  `utils/authErrors.ts` for human messages; deliberate cancellations (closing the Google popup)
  show nothing at all.
- **One-shot actions get a success state, not an emptied form** (see reset-password's
  "Check your inbox" view).
- **A new password's one rule is its length**, 8 characters or more, counted as a person counts them
  (founder call, after NIST: `isLongEnough`). No rules about kinds of character.
- Inline requirement feedback (the password's length) is compact: small type,
  checks animate in as rules are met.
- **Native number spinners are hidden at the `Input` primitive**: they never
  match the filled-input language; don't re-add per-field spinner CSS.
- **Date and time fields open their picker from a click anywhere in the field**, at the `Input`
  primitive (`showPicker()`): Chrome and Edge open it only from the small icon otherwise. Don't
  add per-field picker handlers.
- **A course is picked or typed in `ui/CourseCombobox`**, never a bare text input: it lists the
  semester's courses, filters as the student types, and offers a name no course has as a new one
  (founder call). Course names that differ only in case, spaces or separators are one course
  (`utils/courseSuggestions.ts`), so leaving the field turns "cis3760" into "CIS 3760", and the save
  applies the same rule (`matchingCourse`) after `validateCourseName`, because Enter submits before
  the field is left. With no courses yet it is a plain text field.
- **Numeric fields that live-parse keep the raw string in the field while focused**
  (`ui/NumberField.tsx`): the parent owns parsed/clamped numbers,
  the field snaps to canonical on blur. Controlling an input with a value reformatted on
  every keystroke ("12." re-rendering as "12") resets the caret. A keystroke that leaves no
  number (an emptied field, "-", ".") saves nothing, so deleting a value to retype it never
  writes 0; the field snaps back to the saved value on blur (`parsePercentInput` and
  `weightEdit` in `utils/gradeCalculations.ts`). The mark field is the one where an emptied field
  is an edit: it clears the mark, while "-" or "." still saves nothing (`applyMarkInput`). A
  field whose save is a whole doc write with no debounce (the target grade) saves only when it is
  left, on blur or Enter (`NumberField`'s `onCommit`), and shows the typed value until then, so
  typing "72.5" writes once and the 8 on the way from "85" to empty is never saved. A reload or a
  closed tab loses a value still being typed: don't count on `pagehide` or `beforeunload` to save
  it. In a check on a production build, a Firestore write started in `pagehide` never left the
  page, and one started in `beforeunload` only did when the write stream was already open.

### Motion

- **Two motions: a fade and a pop-in** (founder call). `animate-fade-in` (150ms) for something that
  appears in answer to the student, `animate-scale-in` (120ms, with a fade) for a menu that opens and a
  password rule that is met. Dialogs and popovers open with no animation ("Overlays"). Both ease out
  and stop. Nothing bounces, overshoots, slides in, or shrinks when
  it is pressed; a pressed button only changes color, and a progress bar just has its new length.
- **No entrance animations on app screens.** Fade-up reveals belong to the marketing site; the
  platform is a tool people open many times a day, so screens appear instantly. Motion is feedback,
  always behind `motion-safe:`.
- **Alerts appear instantly, no drop-in fade** (founder decision: a drop-in fade read as cheap and
  fired even on static banners that aren't feedback to any action). `ui/alert.tsx` has no entrance
  animation in its base class; this applies to every Alert everywhere, including conditional
  error/success/rate-limit notices, the same instant-appearance rule overlays follow.
- **Hovering or pressing a control changes only its color** (`transition-colors`), never
  `transition-all`, which also animates size and position. What else transitions shows time, state or
  focus: the rate-limit countdown, the switch's thumb, the chevron that opens the sidebar's courses, a
  text field's focus ring. A hint that shows on hover or focus (a tooltip, the "+" on a calendar day)
  fades with `transition-opacity`.
- **Changing the theme or color** cross-fades the page via the View Transitions API (skipped
  under `prefers-reduced-motion`, falls back to instant). `disableTransitionOnChange` stays ON in
  `ThemeProvider`: per-element CSS transitions during a theme flip cause mismatched fades; the
  crossfade must come from the View Transition only.
- Toggle icons swap with pure CSS (`dark:` visibility), never a mounted-state guard, which
  causes a pop-in flicker.

### Theme tokens

Defined in `globals.css` (`:root` = light, `.dark` = dark) and mapped to utilities via
`@theme inline`. Change them there and in this table together.

| Token | Light | Dark | Notes |
| --- | --- | --- | --- |
| `--background` | `#F7F7F6` | `#131313` | page background (soft dark, not near-black) |
| `--foreground` | `#1A1A1A` | `#F4F4F3` | primary text |
| `--card` | `#FFFFFF` | `#1C1C1C` | panels |
| `--popover` | `#FFFFFF` | `#242424` | menus; a step up from the card in dark, where a shadow doesn't show |
| `--muted` / `--secondary` / `--input` | `#F1F1EF` | `#282828` | tonal fills, and text fields at rest (they are borderless) |
| `--accent` | `#E7E7E4` | `#333333` | hover tone (one step deeper/lighter) |
| `--muted-foreground` | `#5F5F5B` | `#A8A8A5` | secondary text, placeholders |
| `--primary` and its `-hover`, `-text` | per color | per color | the student's color; amber is `#BB5B01` light, `#F69815` dark |
| `--primary-foreground` | `#FFFFFF` | `#171717` | text on primary |
| `--destructive` / `-text` | `#DC2626` / `#B91C1E` | `#DC2626` / `#FF7F73` | errors, deletes |
| `--success` / `-text` | `#059669` / `#06704C` | `#10B981` / `#4EC491` | Submitted, met criteria, an A |
| `--warning` / `-text` | `#D97706` / `#8F5503` | `#F59E0B` / `#EA942F` | In progress, due within a week, a date to check, a B or C |
| `--border` | `#E4E4E1` | `#333333` | structural rules only (no decorative borders) |
| `--control` | `#85857F` | `#7F7F7B` | the edge of a control that has nothing else to show it (the checkbox), 3:1 |
| `--ring` | `#737370` | `#8F8F8C` | focus rings; neutral, at least 3:1 on every surface |

**A color has two steps: a fill and a text.** `bg-primary` is the fill; `text-primary` is a deeper
(in dark, lighter) step of it, through `--text-color-*` in `@theme`. So `text-primary` on
`bg-primary/10` passes AA with no second class, and the same goes for `destructive`, `success` and
`warning`. `styles/themeContrast.test.ts` reads `globals.css` and fails on a pair under 4.5:1 (3:1
for `--control` and `--ring`) on any surface, tint or hover, in both themes and every color. Change
a value and run it.

**The student picks the app's color** (`constants/accents.ts`: amber, green, teal, blue, indigo,
violet, pink, graphite; amber is the default). Each has its light and dark values in `globals.css`
under `[data-accent="<id>"]`. There is no red, which means an error, and no free color picker,
because a picked value can't be held to AA.

- **`primary` is taste, never meaning.** Anything that says something (a status, how soon work is
  due, a grade) uses `success`, `warning` or `destructive`, which no student changes: "In progress"
  in a green app must not look like "Submitted".

**Dark-mode elevation ramp**: page, card, menu, fill, hover, each a visible step from the next. A
fill must read against both the page and a card. What is selected takes the color's tint
(`bg-primary/10 text-primary`) instead of a surface swap, which stays visible in both themes by
construction (`ThemePicker` swaps surfaces, with its own dark fill).

### Corners

**A corner inside a corner runs parallel to it** (founder call; Apple's concentric corners):
`inner radius = max(0, outer radius - the gap between them)`. No component picks a radius. Each takes
its role's, and whatever holds it works the next one out from its own radius and padding, through CSS
variables in `globals.css`.

| Role | Class | Radius | Used for |
| --- | --- | --- | --- |
| surface | `panel` + `panel-body`, or `surface-<px>` with `surface-p-<n>` or `surface-inset-<n>` | set by the class | what holds other things: the panel (30px, 26 on phones), a dialog (30), a menu (14), a popover (22), the save bar (16) |
| card | `rounded-card` with `card-p-<n>` | surface minus its padding, else 10px | a row or a box in a surface |
| control | `rounded-control` (with `control-p-<n>` when it has segments) | surface or card minus its padding, else 10px | buttons, fields, menu items, chips that open a menu |
| part | `rounded-part` | control minus its padding, else 6px | a segment in a control, a toolbar's button, the checkbox, a badge |
| mark | `rounded-mark` | 4px | swatches, the calendar's entries, a focus ring around text |

- **The padding class and the radius go together.** `surface-p-5` is `p-5` that also tells its contents
  their corner; a plain `p-5` on a surface leaves them guessing. Use `surface-inset-5` where the
  surface's sections hold the padding (the dialogs, `SettingsSection`).
- **A surface's radius is larger than its padding**, or the formula leaves its contents square. Work
  from the inside out: 10px corners in 20px of padding need a 30px surface.
- **Where the gap is as wide as the outer radius**, the corners are too far apart to read as nested and
  the formula gives 0. A control there keeps `--corner-min` (6px), so a status chip in a row is tighter
  than the row and never as round as it.
- **Don't nest three surfaces.** A list in a dialog is cards on the dialog, not a tinted box of cards.
- **Corners are squircles** where the browser draws them (Chrome and Edge 139 and later), plain
  rounded corners elsewhere. A squircle cuts less off a corner than a circle of the same radius, so
  subtracting the padding from squircle radii leaves the corner gap up to a fifth too wide. The radii
  above are circle terms: subtract first, then `--corner-scale` (1.841, where both cut the same)
  turns the result into a squircle's. Nested ones then stay within 3% of the gap all the way round.
- `rounded-full` is always a true circle or pill. CSS that writes its own `border-radius: 9999px` or
  `50%` also sets `corner-shape: round` (`color-picker.css`). No clip-path, mask or library squircles:
  they cut off focus rings and shadows. Emails and the landing site keep plain corners.
- Tailwind's own radii (`rounded-lg`, `rounded-[10px]`) don't exist here: `styles/corners.test.ts`
  fails on one, and on a surface whose padding leaves its contents under 6px. `cn()` knows the roles.

**Type**: Manrope everywhere (`--font-sans`), headings in **sentence case** ("Welcome back", not
"Welcome Back"). Sizes and weights: "Type roles".

### Type roles

**A text's class says what it is, never how big it is.** The roles live in `globals.css`
(`@theme`), and each brings its size, line height, weight and tracking. Tailwind's own sizes
(`text-sm`, `text-[13px]`) don't exist here: `styles/typeRoles.test.ts` fails on one.

| Role | Mouse / touch | Weight | Used for |
| --- | --- | --- | --- |
| `text-title` | 26 / 24px | 600 | the screen's one title: the open tab's, Settings, an auth page, an onboarding step |
| `text-heading` | 18 / 19px | 600 | a group on that screen: "To do", a settings group, a course card's name, an overlay's title |
| `text-item` | 16 / 17px | 600 | the name of a thing: an assessment, an empty state |
| `text-body` | 15 / 16px | 400 | everything else, and the page's default: values, buttons, inputs, descriptions |
| `text-meta` | 13 / 14px | 400 | what supports the line above it: a date under "Due tomorrow", column labels, the calendar's entries |
| `text-figure` | 22px | 600 | a number that is the point of its tile (the grade tiles) |
| `text-hero` | 56px | 600 | the auth brand panel and the 404, nowhere else |

- **One title per screen, and nothing on it is louder.** Counts and figures stay under
  it. Below it the eye should find the groups, then the names, then their details.
- **A question is never quieter than its answer.** A form label is `text-body font-semibold`
  (`ui/label.tsx`), what is typed is `text-body` at 400, and both are the same size on every screen.
- **Lead with what the student came for.** In a row or a card the name comes first, then what it
  means for them ("Due tomorrow"), then the fact behind it (the date), in that order on the page and
  in the markup. Two lines of text beside each other never share a size, a weight and a color.
- **Step back with color before size.** Supporting text is `text-muted-foreground`; finished work
  keeps its size and turns muted. Nothing a student has to act on is `text-meta`.
- **A control's text is `text-body`, wherever it is**: buttons, fields, menus, the status chip. A menu's
  items are the same size and weight as the value that opened it, so a choice never changes size
  when it is made. `text-meta` is never on something to press.
- **Weights:** 400 to read, 500 for controls and chips, 600 for names and titles. No `font-bold`, no
  `font-light`. Column labels are sentence case, never capitals.
- The touch sizes are the default; the smaller ones need a mouse and a wide screen. Body text is
  16px on touch because iOS zooms the page into a focused field with smaller text.
- `cn()` knows the roles (`lib/utils.ts`). A new role goes there, in `globals.css` and in this table.

### Component rules

- **shadcn primitives live in `src/components/ui/` with lowercase filenames** (`button.tsx`,
  `input.tsx`, `dropdown-menu.tsx`, ...), the shadcn CLI convention. PascalCase files in the same
  folder (`EmptyState.tsx`, `PanelHeader.tsx`, ...) are shared app components built on those
  primitives; the casing makes the distinction visible at a glance.
- **Customize centrally, never at call sites.** Asetta's look is achieved by editing the variant
  definitions inside the primitive files (cva variants) and the theme tokens, *not* by piling
  override classes onto `<Button className="...">` at usage sites. If a call site needs more than
  layout classes (width/margin/grid placement), the variant is missing and must be added to the
  primitive.
- **Use the `cn()` helper** (`src/lib/utils.ts`, clsx + tailwind-merge) for all conditional
  class composition. No template-literal class concatenation in new code.
- **Composition over duplication**: build app-level components (e.g. `AuthShell`) *from*
  primitives (`Button`, `Input`, `Label`, ...); don't fork primitive markup.
- **The notes editor stays slim** (founder call): Tiptap with StarterKit + Link +
  Placeholder only (`components/editor/RichTextEditor.tsx`). Underline and text-align were
  removed on purpose; adding an extension needs a founder decision.
- **Actions that change or remove a row live in its "..." menu** (founder call; `RowMenu` in
  `tables/assessments/`), so the row itself only reads and takes notes. Name the trigger after its
  row ("More actions for Midterm exam"). An item that deletes takes `DropdownMenuItem`'s
  `variant="destructive"` and comes last.

### Icons

- **One icon max per element** (a button, a dropdown trigger, a menu item). Icons carry
  meaning (status: status chips, the save indicator; navigation: tab bar, chevrons, back
  arrows), **never decoration**.
- **Dropdown triggers show value + chevron only**, always `ChevronDown`, which never turns. No leading glyph next to the current value
  (the semester switcher, the course picker and the filter triggers).
- **Selected menu items get a highlighted background, not a checkmark** (founder decision: a check
  costs an icon slot and a layout gutter for a state a tint communicates better). `DropdownMenuItem`
  accepts `data-selected`, styled `bg-primary/10 text-primary`, the same tint used for
  selection under "Theme tokens", never a plain `bg-accent` swap (indistinguishable from the item's
  own hover/focus state). Action items in the same menu (e.g. "Manage semesters") may keep one
  identifying icon.
- **Menu items are separated by a subtle gap** (`space-y-1` on `DropdownMenuContent`, defined in
  the primitive) so hover/selection tints read as discrete pills and never bleed into each other.
- The sidebar and the bottom bar have an icon per place: navigation aids, not decoration.
- **Empty states have no icon** (founder call: a different glyph on every blank tab read as
  clutter). Only a load error keeps one, because it says something: offline, failed (see "Tab panels
  & empty states").

### Theming rules

- **New code uses semantic tokens only**: `bg-background`, `text-foreground`,
  `text-muted-foreground`, `bg-primary`, `border-border`, `ring-ring`, etc. Never raw palette
  classes (`text-gray-600`, `bg-amber-100`) and never the legacy `light-*`/`dark-*` pairs.
- **Semantic tokens are CSS variables** defined once in `globals.css` for `:root` (light) and
  `.dark` (dark). Because tokens flip with the theme, new components need **no `dark:` variants**
  except for genuinely asymmetric cases (e.g. shadows that only exist in light mode).
- **Exact token values are locked** in the "Theme tokens" table. Amber is Asetta's own color: the
  default, the logo and the emails.
- **No legacy styling.** The old `light-*`/`dark-*` token families and the `.btn-*`/`.input`/
  `.form-*`/`.card*`/`.badge*`/`.modal-*` utilities no longer exist; reintroducing any of them is
  a regression. Reach for a semantic token or a `ui/` primitive. What `globals.css` holds is
  intentional: semantic tokens, the type and corner roles, the shadow/font/animation `@theme` scales,
  safe-area utilities, scrollbar styling, the roles of bare headings (those typed in a note), and
  the SVG logo filters.

### Dark/light mode rules

- Strategy: class-based (`.dark` on `<html>` via `@custom-variant`), managed by **next-themes**
  (`ThemeProvider` in `_app.tsx`, `defaultTheme="light"`). It owns the no-flash pre-hydration
  script and persistence (`theme` key).
- **Theme is a Light / Dark / System choice** set in Settings, Display (`ThemePicker`, a segmented
  control of native radios). It applies **immediately** via `setThemeWithTransition`
  (`utils/theme.ts`): the crossfade, not a Save round-trip. `defaultTheme` stays `"light"` on
  purpose: System is an explicit opt-in, so no existing user's appearance changes without their
  action. When rendering UI keyed off the selected theme, guard the highlight with a mounted flag
  (theme is undefined pre-hydration) but always render the controls so layout doesn't shift.
- **The color applies and is kept the same way** (`AccentPicker`, under the theme in Settings):
  `setAccentWithTransition` (`utils/theme.ts`) sets `data-accent` on `<html>` and saves it in this
  browser, like the theme. A script in `_document` puts it back before the first paint, so a page
  never flashes amber. An element with its own `data-accent` takes that color (the swatches).
- **Never** read/write theme localStorage directly and **never** touch
  `document.documentElement.classList` manually; `useTheme()` from next-themes is the only API.
- A surface that is deliberately the same in both themes (e.g. the auth brand panel) opts in by
  putting the `dark` class on its root element; tokens inside then resolve to dark values.
- Components must render correctly in both themes *by construction* (semantic tokens). Any
  `dark:` override in new code needs a comment justifying it.

### Quality bar for every screen

- Keyboard: visible `focus-visible` rings on all interactive elements; logical tab order. Rings are
  neutral (`--ring`), never amber (founder call): 2px on controls, where only the keyboard shows
  them, and 1px on text fields, where a click does too. An open menu marks its trigger with the
  hover fill, never a ring.
- Existing `aria-label`s and form semantics are preserved or improved, never dropped.
- Touch targets at least 44px on mobile. An `icon-sm` button draws at 32px for dense rows and takes
  taps over 44px on a touch screen (the variant's `after:` hit area), so nothing moves; never resize
  it at the call site.
- Motion is subtle and respects `prefers-reduced-motion`.
- Contrast meets WCAG 2.2 AA in both themes: 4.5:1 for text under 18px (placeholders and text
  on tinted chips included), 3:1 for large text and the edges of controls.
- Manually verified in **both themes** and at mobile width before the task is called done.

**Windows and macOS checklist.** Run it on each screen a change touches, on Windows (Chrome,
Edge, Firefox) and macOS (Safari, Chrome); where no Mac is at hand, Playwright's WebKit stands in
for Safari, and the PR says so.

- Text renders in Manrope, not a fallback, and stays sharp at 125% and 150% display scaling (the
  usual Windows laptop settings).
- Native controls (date, time, select, checkbox, file input) show their whole value in every
  browser (Firefox draws date and time fields wider than Chrome) and follow the theme in dark mode.
- A keyboard shortcut hint names the modifier of the viewer's OS (Ctrl on Windows, Cmd on macOS),
  or there is no hint.
- Nothing is reachable by hover only: a touch laptop or phone has a visible way to every control,
  and focus rings show for the keyboard.
- File picking and drag and drop work from File Explorer and from Finder.
- A grid names its phone column (`grid-cols-1`). Without it the longest name inside (a course, a
  file) sets the column's width and the page scrolls sideways, so check with a very long one.
- At 320, 375 and 390px: no sideways scroll, 44px targets, and nothing hidden behind the bottom
  nav or the on-screen keyboard.

### Theme control and context switchers

**Placement rule for the theme control** (founder decision): the light/dark
`ThemeToggle` is on auth pages only (top right, but after the form in reading order, so the
keyboard and a screen reader reach the form first); inside the app, theme lives ONLY in Settings, Display
(the Light/Dark/System selector, the color under it), not in the header or user menu. Both are
set-and-forget preferences, not daily controls.

**Selector pattern** (founder decision): context switchers (semester, and future
course/term pickers) are a single dropdown control: current value + options, the selected one
tinted per "Icons" (no checkmark), + related actions (add/manage) in one menu. No pill rows with
satellite icon buttons.
Context-switcher state derives from the URL: the active semester is the `[semester]` route
segment (first semester when absent), switching is just a `router.push`, and selection state is
never duplicated into component state (duplicating it caused a flicker on switch).

### The chrome

- **The sidebar frames the app from `lg` up** (founder call; `layout/Sidebar`): the semester switcher,
  the four places (Overview first, since the app opens there), and the student's menu at the
  bottom. No greeting and no in-app branding: the wordmark lives on auth pages only (founder
  decision; the marketing site owns the brand).
- **The sidebar is its own surface, tinted with the student's color** (founder call; `sidebar-tint`):
  7% of it in the page's background, so it stands apart from the panels without a border. The utility
  also sets `--secondary` and `--accent` there, so a button or a hover on it takes more of the same
  tint instead of gray. What opens from it (menus, the semester dialogs) is portaled out, or it would
  take on the tint too.
- **It collapses to a rail of icons** (founder call), kept in this browser (`sidebarCollapsed`). Each
  icon shows its name beside it on hover and focus (`RailLabel`), which is also its accessible name.
  Like every tooltip it sits on `bg-popover` with `shadow-lg` and a faint ring, so it follows the
  theme (a light card in light, a dark one in dark), never an inverted `bg-foreground` chip.
  It changes at once, with no slide. `AppShell` sets `--sidebar-width`; anything that lines up with
  the sidebar (the save bar) uses that, never a number.
- **Pages use the whole width** (founder call): no max width on the content. A tab fills a wide screen
  by changing its layout, never by stretching one column: the list shares the width between its
  columns, course cards fit as many as there is room for, and the Add tab goes to two columns.
  Settings stays one centered column of groups. Nothing a student reads
  across (a label and its control) sits more than a column apart.
- **Below `lg`** (`AppShell`), a bar with the semester, "+" and the avatar, and a fixed bottom bar with
  the same four places, on every signed-in page (`BottomNav`: `size-5` icon over a `text-meta` label, `bg-card shadow-soft`,
  `pb-safe`, z-40, below the overlays' z-150). Content keeps `pb-24` so nothing hides behind it.
- **Both navigations are a `nav` of buttons** from one list (`layout/navigation.ts`), the open one
  marked `aria-current="page"`: in the sidebar a raised `bg-card` item, semibold, its icon in the app's
  color.
- **Courses opens to list the semester's courses** in the sidebar (founder call): a chevron beside
  Courses shows or hides them, kept in this browser (`sidebarCoursesOpen`, closed at first), and a
  course's page opens the list. Each course has its dot and, in `text-destructive`, its overdue
  count. On a course's page the course is the raised choice and Courses only keeps its colored icon.
  The rail lists none; on a phone the course cards lead to each page.
- **"Add" is the panel's primary action, not a place.** `PanelHeader` puts it in the same corner of
  every tab, except the Add tab itself.
- **Every signed-in page uses `AppShell`.** Settings gets its semester from `?semester=` (`UserMenu`
  adds it), so the sidebar keeps showing it and leads back to it.
- **The dashboard opens on the Overview** (founder call; `OverviewTab`), which took the place of the
  statistics strip: what is overdue, the week ahead, each course against its target, and the term's
  weight by week. Statuses change there in place, and a course opens its page.

### Assessments table

- **The list reads in the order a student asks** (`AssessmentRow`): what it is, for which course, when
  it is due, then its weight, status and actions. The due column leads with what the date means ("Due
  tomorrow", tinted by `urgencyTextClass`) and puts the date under it. Finished work is muted.
- **One menu holds both what the list shows and its order** (founder call; `ViewMenu`, kept by
  `useTableSettings`): "Show" (all assessments, to do, overdue, due this week, done) and "Sort by" (due date,
  course, weight). Its button names the filter, and the sort when it isn't the due date ("To do, by
  course"). Chronological is the default and the order inside every other sort
  (`arrangeAssessments`). A sort by something the rows don't show isn't offered.
- **The list has the app's search** (`ui/SearchField`, founder call): every word typed must be in the
  name or the course (`matchesSearch`). It isn't kept, so nobody comes back to a half-empty list.
- **Bulk actions touch only the rows on screen.** A selected row that a search or the filter hides is
  left alone, and is selected again once it shows.
- **Phones select on request**: a card shows its checkbox only after "Select" over the list, which
  turns into "Select all" and "Done". A wide screen keeps its checkbox column.
- **Finished work folds away** (`isFinishedEarlier`): with the list in date order, showing everything
  and nothing searched, three or more assessments that are done and due before today sit behind one
  row at the top ("5 finished before today"), which opens them in place. Any other filter, sort or
  search shows them as usual.
- **The line under the title says what needs the student now**: "1 overdue, 3 due this week"
  (`PanelHeader`'s `summary`), from the same rules as the filters of those names.
- **One grid template, two consumers.** The desktop column tracks live in
  `tables/assessments/tableGrid.ts` (`assessmentGridClass(columns)`); the headers, read and rows
  must both consume it. Never re-declare columns, or labels drift off their data. Columns:
  checkbox · task · course · due · (weight) · status · actions, every one left-aligned with the same
  gap, so the eye moves in even steps. The task takes the spare width, the course some of it, and no
  column sits alone across a gap. In a narrow list the course goes under the task (`taskCellClass`).
- **The list is laid out by its own width, not the window's**: `list-sm:`, `list-md:` (columns),
  `list-lg:` (the course's own) and `list-xl:` (columns that share a wide screen) are container
  variants in `globals.css`, because the sidebar takes 240px the window's
  width doesn't show. Dialogs stay outside the container, which would trap them.
- **The rows don't repeat a course their heading names** (one course's view, or "By course").
- Rows are tonal cards (`rounded-card card-p-4 bg-secondary/50`), tightened to `py-3` in columns. On phones everything in a card shares its left edge: the checkbox sits by the menu.
- **A date in a list comes from `formatDue`** (`utils/dateUtils.ts`): no year when it is this year's.
- **An assessment is edited in its place in the list, never in a pop-up** (founder call;
  `AssessmentEditForm`). The row opens into a labeled form on a raised card (`bg-card shadow-lg`, a
  faint ring), not `bg-popover`, whose dark gray hides the fields. The name has the focus, Enter saves, Escape cancels,
  and closing puts the focus back on the row's menu. It owns its draft; what may be saved is
  `checkEdit` (`utils/assessmentEdit.ts`). A wrong field says so under itself, and a refused save keeps
  the form open with what was typed.
- **A note is read and written on its row, never in a pop-up** (founder call; `RowNote` and
  `NoteEditor` in `tables/assessments/`). Closed, it shows its first two lines as plain text
  (`notesText`), so a long note never makes a long row; a click anywhere on it opens the editor in
  the same place, whole. A row without one shows "Add note". One note is open at a time. It saves as
  the student types (`useAssessmentAutoSave`) and flushes on close, so Done and Escape only close
  it; a refused save keeps it open with the text and "Try again". Never render stored note HTML in
  the row.
- **List rows hover with `transition-colors hover:bg-accent/50`**, the shared row-hover recipe
  (grades breakdown, assessment rows, overlay list rows). Full `hover:bg-accent` is reserved
  for clickable *cards* that navigate (course cards).
- **The filter asks what is left to do** (the founder's call): "To do" is Not started and In progress,
  "Done" is Submitted and Missed, so a missed assessment never clutters the to-do list and no filter
  called "Submitted" lists a Missed one. "Overdue" and "Due this week" split the dated part of To
  do, and the tab's summary line counts by the same rules. The rule is `matchesAssessmentFilter` (`utils/semesterAssessments.ts`); the stored keys
  (`not_submitted`, `submitted`) are older than the labels and stay, so a saved filter carries over.
- **A course's page titles the panel with a breadcrumb**: "Courses / {course}" as the
  `PanelHeader` title; the parent crumb is a muted text button (`text-muted-foreground
  hover:text-foreground`) that navigates back, the current name truncates. No separate back
  row; `PanelHeader.title` accepts a ReactNode for exactly this.
- **Urgency labels and tints come from `utils/urgency.ts`** (`daysUntilLabel`,
  `urgencyTextClass`), shared with the course cards; never re-derive the thresholds (3 days or less
  destructive, 7 or less warning, else neutral).

### Course cards

- A course card is a tonal card (`rounded-card card-p-5 bg-secondary/50`, hover `bg-accent`,
  keyboard-activatable) with exactly one emphasized element: the course name (`text-heading`,
  `line-clamp-2`), with its actions in a "..." menu beside it (`CourseMenu`: its grades, its name and
  color), always visible.
- **A card with its editor open is not a navigation surface**: its click/key
  handlers bail while editing. This also swallows the click browsers synthesize ON the card
  (nearest common ancestor of press and release) when a drag starting inside the non-portaled
  color popover is released over the card; `stopPropagation` inside the editor cannot catch
  that click because it never bubbles through the editor.
- Under the name, what's next: the assignment (`font-medium`, truncated), then its urgency and date
  in `text-meta`, and "{n} overdue" in `text-destructive` when there is any. With nothing upcoming:
  `text-success` "All done" when nothing is pending, else a muted "Nothing due next".
- Last, a **quiet completion meter**: a full-width `h-1.5` rounded track (`bg-foreground/10`) filled
  `bg-primary` (or `bg-success` at 100%; completion is not a grade, so no red), over "{done} of
  {total} done" and the course's grade so far in `text-meta`.

### Course colors

- **A course's color is user data, not theme styling**: any `#RRGGBB` hex, chosen per course,
  stored as `color` in the course's `coursePreferences` doc (its ID: "User text never goes into
  a Firestore path as is" in Part 1), rendered via **inline style**: the one
  sanctioned exception to the tokens-only rule (same class of exception as progress-bar
  widths). The same hex renders in both themes; how a custom pick reads on each theme is the
  user's call. Malformed stored values are dropped on read and the default takes over.
- **`src/constants/courseColors.ts` owns resolution**: `resolveCourseColor(stored, courseName)`
  returns the stored hex or a stable djb2 name-hash default from `COURSE_COLOR_PRESETS` (six
  mid-range steps in spectral order, chosen to read on both themes; also the picker's
  quick-picks; never reorder them, or hash defaults would shuffle). Defaults are derived, never
  written; explicit choices survive renames via the existing rename batch.
- **The dot recipe** (`ui/CourseColorDot`): `size-2 rounded-full` beside the course name,
  `aria-hidden`: decorative reinforcement next to visible text, never the only identity
  carrier, never interactive, no tooltip. Course names keep their type role and text
  tokens (no colored course-name text, no tinted badges, no colored borders).
- **The picker** (`ui/CourseColorPicker`): a form-native trigger opening the `ui/popover`
  primitive with a react-colorful saturation canvas + hue slider (skinned in
  `styles/color-picker.css`), a hex field, and the preset quick-pick row. The trigger has two
  variants: `field` (filled-input look: `bg-input` control with a `size-4 rounded-mark` swatch
  + mono hex text, tonal hover) and `swatch` (compact square for dense rows). **No scaling
  hover effects anywhere** (transform motion on hover reads as jitter; the
  same reason the popover has no entrance animation). Instant-apply: drags commit debounced
  (~400ms, one Firestore write per gesture), presets and valid hex entry commit immediately,
  closing or unmounting flushes any pending commit; failures surface an inline destructive
  alert. **Never a native OS color input.** While the popover is open the trigger echoes the
  live draft (the preview must never lag a drag; only the Firestore commit is debounced).
  Duplicate colors across courses are allowed by design (founder call).
- **Scope (founder call)**: colors appear only as the dot beside course names.
  Deliberately not on the calendar's grid (its entries are colored by status), in notification emails
  or in the ICS export; no per-assessment colors; no color field on the Add assessment form (new courses get the hash
  default).
- **Popovers inside blur-scoped editors render without a portal**, so the editor's `relatedTarget`
  containment check keeps working, and the popover stops Escape propagation, so Escape closes the
  popover, not its host editor. (In general: an editor that submits on blur scopes the check to its
  whole container, and inline pick targets either stay inside that container or never take focus.)
  **The editor container itself is `tabIndex={-1}`**: Safari and Firefox on macOS never focus a
  clicked button; they move focus to its nearest focusable ancestor. Inside a keyboard-activatable
  card that ancestor was the card, so clicking the picker trigger closed the editor on Mac only.

### Tab panels & empty states

- **The tabs are views of one thing, so they share one anatomy** (founder call). Top to
  bottom, in a `panel` with `panel-body`:
  1. `ui/PanelHeader`: the tab's name as the sidebar has it, on a fixed 40px line; under it the
     `summary`, one fact that answers the tab's question ("1 overdue, 3 due this week", "4 courses, 6
     of 12 assessments done"), never a description of the tab; on the right the tab's controls, the
     one that says what is on screen first (search and `ViewMenu`, `MonthStepper`), and "Add" last,
     in the same corner of every tab. From `lg` up the sidebar already names the tab (founder call),
     so the name is the page's heading for screen readers only and the summary leads, in
     `text-item`, level with the controls. A page the sidebar doesn't name keeps its title on screen
     (`titleVisible`): the Add tab, and a course's page, since the rail names only Courses.
  2. Cards of one kind: `rounded-card bg-secondary/50` rows, course cards and calendar days, 10px
     corners, `hover:bg-accent/50`. Columns have `text-meta` labels, are left-aligned and share one
     gap. No borders, no boxes around the cards.
- **What is the same thing looks the same on every tab**: a name is `text-item`, with its course (dot
  and name) and details under it in `text-meta`; a due date reads by `urgency.ts`; a status is the
  chip with its icon and word (`StatusSelect` to change, `StatusChip` to read), never a color alone; a
  chip that is only read hugs its word, while a menu may fill its column; a card's actions are in its
  "..." menu.
- **The controls never slide over the title**: when both don't fit on a line, the controls take the
  next one. A title that can shrink under them covers the calendar's arrows at some widths, and they
  can't be clicked.
- **The calendar is a grid of day cards, and every day is a button** (`CalendarGrid`): it opens
  `DayDialog`, with what is due that day, its statuses to change, a pencil to edit each (the list's
  own form, shown alone in the dialog while it is open; Escape closes the form, not the day), and a
  form to add to it; an empty day opens on the form (founder call). One day has the tab stop; the arrow keys, Home, End, Page Up and
  Page Down move it, across months too (`utils/calendar.ts`). A day's entry is the assessment's name
  under its status icon, with a time only when it isn't 11:59 PM. A phone's cell has dots, and the
  month follows as a list (`MonthAgenda`).
- **A course's page is its grade and its assessments** (founder call; `CoursePage`, inside Courses as
  `?course=`, which old Grades links open too). First one card (`GradeSummary`): four figures side by
  side, each a `text-figure` over its `text-meta` label (the grade, what the target still takes, the
  points earned, what the weights add up to), and under them a full-width meter of the grade in the
  app's color with the target marked on it, the target's field at its end. A figure that needs a
  word says it on a third line under its label ("10.5% over 100%", "5% not listed yet"), never in a
  loose line elsewhere. Then each assessment with its status, weight, mark and points; the list has
  no total row. The save status sits on the panel header's line, where showing it moves nothing.
- **A course's page opens at once.** The open course is state in `TabContext` beside the tab, set
  with it before the shallow route lands, so a course opened from another tab never shows the list
  of courses first. Its target comes from the course-preferences listener (`useCourseColors`, which
  the panel's spinner waits for), never a read of its own.
- **A grade is a percentage** (founder call): no letter and no GPA, since scales differ by school
  and country.
- **The Overview** (`OverviewTab`, `components/overview/`) is two columns on a wide panel
  (`list-lg`): overdue work (with its date, `DueItem`'s `showDate`) and the week ahead on the left,
  the courses and the workload on the right. The week ahead is seven day buttons from today, each
  with a dot per assessment in its course's color, and the chosen day's list under them; it opens on
  the first day with something due. Each course shows its grade on a meter with its target marked.
- **The workload chart** (`WorkloadChart`) is one series in the app's color: a column per week, at
  most 24px wide with a 4px rounded top, and only the heaviest week labeled. Each column is a button
  whose accessible name gives its week, weight and count, with the same in a tooltip on hover and
  focus; the chart is one tab stop, and the arrow keys, Home and End move between weeks. A dot under
  the baseline marks this week.
- **An assessment is added and edited with the same fields** (`forms/AssessmentFields`, checked by
  `checkEdit`): the Add tab has them all, a calendar day leaves out what it already says. Writes go
  through `hooks/useAssessmentWrites.ts`.
- **The Add tab names its two ways in** ("From a course outline", "One at a time") as headings.
  The consent box sits above the drop zone, and once it is ticked, picked files are read at once:
  no button to press. "Extract assessments" shows only while picked files wait for the box, or to
  try again after a refusal. A new assessment's date starts empty unless a calendar day gives it,
  so nobody saves today's date without picking it.
- **Empty states are `ui/EmptyState`, never hand-rolled**: a `text-item` title, one supporting
  sentence (`max-w-md`, balanced), optional single action, `py-12` (callers pass no padding
  overrides). No icon, except a load error's (`ChunkLoading`, `LoadErrorScreen`): a `size-5` lucide
  icon in a `size-10` `bg-secondary` circle.
- **A true-empty state leads to uploading** (founder call): its one action is "Upload an outline",
  which opens the Add tab, since an outline is how a new student's term arrives. A control with
  nothing to act on yet isn't shown: on a semester with no assessments the header has no search,
  filter or export, and no "Add" (`PanelHeader`'s `withAdd`), since the empty state already leads
  there. The calendar keeps its month and "Add": an empty month is still a place to add to.
- **Empty-state copy formula**: "No {things} yet" for true-empty (or a state description like
  "No semester selected"); "No {things} found" ONLY when items exist but a filter matched
  nothing; sentence case, one supporting sentence, at most one action.

### Settings page

- One centered `max-w-2xl` column of titled groups (Profile, Display, Email reminders, Account) on a
  single scroll, as settings pages usually are (founder call): never two groups side by side, and no
  list of the groups beside them, since the sidebar is already there. No tab bar. Each group has an
  `id`, so a link can open on it (the reminder email links to `#reminders`). A group is an `h2` over one card (`SettingsSection`) whose rows are divided by
  hairlines (`SettingsRow`: label and description on the left, control on the right; a field or menu
  drops under its label on phones). Never a tinted card inside that card, and no explainer under a
  group's title: the rows explain themselves.
- **A student deletes their own account** (the founder's call; Account, last row). `DeleteAccountDialog`
  says what goes, asks for a fresh sign-in (the password, or Google's own window for an account
  without one) and the word "delete" typed out (`isDeleteConfirmed`: case and spaces don't count).
  What the route does is in Part 1 ("API routes and server code"); the client then signs out and
  loads `/`. The dialog is portaled to
  `document.body`, because Settings is one form and a form can't hold another. Any other open
  session signs itself out when its user doc disappears (`listenToUserDoc`): its token works for
  up to an hour, and a save in that time would make a new doc for an account that no longer exists.
- **Avatars are initials only** (founder call): `ui/Avatar` renders the first letter
  of the display name. No photo uploads and no icon picker.
- **Everything that is picked applies at once** (theme, switches, reminder timing): the controls
  read the live doc, which shows the local write at once; a refused write is reverted by Firestore
  and shows an inline destructive alert in its group.
- **What is typed saves from one bar** (`SaveBar`): the name, the institution and the reminder
  address. It floats over the bottom of the page while something is unsaved, so showing it moves
  nothing, and it offers Discard. Enter in a field saves too. A save clears the edits it wrote.
- **The reminder timing says when reminders go out**, beside its menu for every choice, in the
  Email reminders group and in onboarding's notifications step alike: "Reminders go out at about
  9:30 AM in your time zone". The menu's trigger is `aria-describedby` that line; the custom-days
  row adds only its range ("Choose between 1 and 30 days").
- **The last line links to the source** (`constants/links.ts`), under the groups and outside any
  card. The license asks a hosted version to offer its code, so the link stays.
- A page outside the dashboard (Settings) keeps the sidebar, with no place marked, and its own
  in-page `text-title` ("Settings"). On phones it has the top bar without the semester and "+", and
  the bottom bar with no place marked, which is the way back; the save bar floats above it.

### Onboarding

- **Three steps, each one thing to do** (founder call): the semester, under the welcome ("Welcome,
  Jo"); the outlines; reminders. No step only to greet or to say it's done, and nothing asked that
  Settings holds (the institution).
- **Uploading is the step's action**: the drop zone leads, and moving on is "Skip for now" in the
  `secondary` style until something is uploaded, then "Continue" in the primary one.
- **Progress is one bar and "Step 2 of 3"**, no numbered circles or percentage. "Skip setup" is on
  every step but the last, whose "Finish" saves exactly what it shows and stays disabled while a
  reminder address is half typed.

### Scrollbars

- **The browser's own scrolling, one look on every desktop OS, no JS** (founder call). `globals.css`
  is the only place scrollbars are styled: a 10px bar with a rounded 6px thumb (`--muted-foreground`
  at 35%, 60% on hover) on a clear track, no arrow buttons. Chromium and Safari draw it from
  `::-webkit-scrollbar` (under `pointer: fine`); Firefox gets `scrollbar-width: thin` in the same
  color. Touch screens keep their native overlay scrollbars. No scrollbar libraries and no
  per-component scrollbar CSS. The landing site uses the same recipe in its muted text color;
  keep the two in step.
- **Never set `scrollbar-width` or `scrollbar-color` where `::-webkit-scrollbar` applies**: Chrome
  ignores every `::-webkit-scrollbar` rule on an element that has either. The Firefox rule sits
  behind `@supports not selector(::-webkit-scrollbar)`.
- **The page keeps its scrollbar strip** (`scrollbar-gutter: stable` on `html`), so content never
  shifts sideways between short and long pages. Nothing else may make room for the scrollbar: a
  menu is never modal (`ui/dropdown-menu.tsx` sets `modal={false}`), because Radix's modal mode hides
  the scrollbar and pads the body for it a second time, which squeezed every page by 10px whenever a
  menu opened. Overlays lock the page with `useScrollLock`, which knows about the strip. Never put
  `scrollbar-gutter` on `*`: it reserves a blank strip inside every `overflow-hidden` box.
- **One scroller per surface**: a scrolling area never sits inside another one. An open note grows
  with its text and the page scrolls it, while its toolbar sticks to the top of the window.

### Overlays (the modal recipe)

- Panel: `fixed inset-0 z-150 bg-black/60` backdrop (click closes; panel stops propagation),
  `max-w-sm surface-30 surface-inset-5 bg-card shadow-lg`; header row = `text-heading` title + ghost X;
  `role="dialog" aria-modal`. **No entrance animation**: overlays appear instantly (pop/scale
  effects read as tacky; founder decision).
- **Every overlay locks the page with `useScrollLock`** (`hooks/useScrollLock.ts`; pass `isOpen`
  when the overlay stays mounted while closed). Overlays share the lock, so stacked ones keep the
  page locked until the last closes. It swaps the page's scrollbar strip for body padding, so the
  backdrop covers the whole window and nothing behind it moves; a fixed full-width bar keeps its
  width with `right-[var(--scroll-lock-strip,0px)]` in place of `inset-x-0` (the mobile bottom
  nav). Never set `overflow` on `body` or `html` by hand. The landing site has an identical copy
  of the hook (the apps share no code); change both together.
- **One surface owns one concept, one entry point opens it.** Creation and management of the
  same object live in the SAME overlay (the Semesters modal has the add input at top, never a
  separate floating input), and exactly ONE control leads there (a single "Manage semesters"
  item, never two menu entries opening the same surface). Auto-focus the create input only when
  the list is empty.
- **A dialog keeps the keyboard** (`hooks/useDialogFocus.ts`): it opens with the focus inside, Tab goes
  around, Escape closes, and the focus goes back to what opened it, or to the menu's button when a
  menu item opened it (the item is gone by then). Every dialog has it; pass `isOpen` when the dialog
  stays mounted while closed, which also keeps it from reading `document` on the server.
- A dialog that can grow past the window (a form in `DayDialog`) scrolls inside itself
  (`max-h-[calc(100dvh-2rem)] overflow-y-auto`), so its buttons are never out of reach.
- Menus are above dialogs (`z-200` over `z-150`), since a dialog can hold one.
- Lists inside overlays are cards on the dialog itself (`rounded-card card-p-3 bg-secondary/50`,
  `gap-1.5`), never a tinted box of cards, with the shared row-hover recipe (`hover:bg-accent/50`)
  with ghost icon actions (pencil/trash), "Current"/status
  chips as `bg-primary/10 text-primary` pills. Read-only status chips reuse `statusTintClasses`
  exported from `StatusSelect`; never re-derive the tint mapping.
- **Deleting an assessment never asks first** (founder call): it is gone at once, and a notice offers
  Undo (`useUndoableDelete`, `ui/UndoNotice`), which writes the docs back as they were
  (`restorableAssessment`). Each delete and each undo is one batch. The notice takes the focus, since
  the row is gone, and leaves after 8 seconds, except while the pointer rests on it or the keyboard
  brought the student there (then it waits for them, and Escape closes it).
- Confirmation dialogs, where a step can't be undone (leaving onboarding, deleting a semester), are
  `common/ConfirmationModal` (recipe panel, ghost Cancel + filled confirm; `variant="danger"` maps to
  the destructive button). No decorative icons in confirmations. Deleting the account is the one
  that asks for more than a click, so it has its own dialog on the same recipe
  (`settings/DeleteAccountDialog`, "Settings page").
- Modals that must escape a stacking context (`ExtractionSuccessModal`,
  `ApiLimitReachedModal`) portal to `document.body`; recipe `z-150` still applies.
- Content-listing overlays (e.g. `DayDialog`) may widen to `max-w-lg`; `max-w-sm` is the
  confirmation-dialog size.

### Email

- **One layout, one builder per email.** `lib/emailTemplates.ts` holds the shared layout and a
  builder per email (`reminderEmail`, `welcomeEmail`, `confirmAddressEmail`) that returns
  `{ subject, html, text }`;
  `lib/email.ts` only delivers. A new email is a new builder on the same layout, never a second
  layout. Every email has a matching plain-text part and a hidden preheader.
- **The surface language carries over**: the `--card` surface, one tonal panel for the key detail
  (`--secondary/50`, the assessment-row tone), one flat amber button at the platform's `sm` size,
  amber only on that button and the logo mark. No header bands, borders, shadows or emoji.
  Copy follows "Surface language". Course color dots stay out of email (see Course colors).
- **Mail clients are not browsers**: table layout, light theme as inline styles (some clients
  strip `<style>`); the `<style>` block only adds the dark theme via `prefers-color-scheme`
  (Apple Mail) and the Apple data-detector reset. Colors are the theme tokens in amber,
  whatever color the student gave the app: light inline, dark in the media query. Light/dark follows the reader's mail app, never the Asetta theme setting
  (the Gmail apps invert on their own; Gmail web is always light).
- **Type**: Manrope (loaded from Google Fonts, Outlook guarded) first in a system stack; Apple
  Mail and iOS Mail show it, Gmail and Outlook never load web fonts and fall back. Email has its own
  sizes: 20px heading, 16px assessment name, 14px body, 12px footer.
- **Logo**: `public/images/email-logo.png`, the mark in Asetta's amber on transparent, 84px
  shown at 28px beside the live-text wordmark (Gmail doesn't render SVG). Regenerate it from
  `Asetta_Logo.svg` if the mark changes.
- **Escape every user value** with `utils/escapeHtml.ts` in HTML; collapse whitespace in
  subjects. The welcome email carries the account name only for a verified address.
- **Preview before sending**: `npm run dev:web`, then open `/api/dev/email-preview` (404 outside
  development; `format=text` shows the subject and plain text). Test sends go to the founder's
  own address only.
