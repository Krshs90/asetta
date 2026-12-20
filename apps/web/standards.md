# Asetta Engineering & Design Standards

**This file is the single source of truth for code norms and UI styling/theming on the main
platform.** Read it before writing or reviewing any code. If a change conflicts with this file,
either the change is wrong or this file must be updated in the same change; never let them drift.
It holds current rules only; history lives in `docs/AUDIT-archive.md` and in git. The verification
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
  changing what `_app` or a page imports, compare `npm run build`'s First Load JS with the
  Baseline in `docs/AUDIT.md`.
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
  fields you mean to change, never a whole object read back from Firestore (the old edit row
  wrote the doc's own `id`).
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
  `true`, which once saved switched-off reminders as on.
- Comments explain constraints the code can't express (see the adjust-state-during-render note in
  `components/pages/dashboard-tabs/GradesTab.tsx`), never narrate what the next line does.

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
  then tested. There are no component or network tests yet.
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
- **Known bugs are `it.fails`**: assert the correct result and name the open `docs/AUDIT.md` item
  (`it.fails("A<n>: ...")`). Use `it.todo("A<n>: ...")` when the fix lives outside the function
  under test or isn't designed yet. Only `it.fails` and `it.todo` names carry an ID, the open
  item's; no other `it` or `describe` name carries an item or batch ID. The fix turns the
  `it.fails` (or `it.todo`) into a plain `it` named for the behavior and drops the ID. Vitest fails
  an `it.fails` that starts passing, so it can't be left behind. An `it.fails` also passes when the
  test throws for an unrelated reason, so run a new one once as a plain `it` and check it fails on
  its assertion. Never assert a known bug as correct behavior.
- **A logic fix starts with a failing test** (the items marked test-first in `docs/AUDIT.md`).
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
- **Buttons are flat fills**: `default` (amber, hover darkens via `--primary-hover`),
  `secondary` (tonal, hover deepens via `--accent`), `ghost`, `link`, `destructive`.
  **There is no `outline` variant**: boxed/bordered buttons don't exist in this language; pair
  one primary CTA with a ghost/secondary, never two boxed buttons.
- **No gradients, glows, badges-as-decoration, or fixed-dark sections.** Brand surfaces (e.g. the
  auth panel) are tonal bands that follow the active theme.
- **Headings are solid `foreground`**, with no colored or highlighted words. Amber appears only on
  primary buttons, the logo, links, switches that are on, and today's date in the calendar (a solid
  amber circle with `text-primary-foreground`, plus a "Today" label where the cell is wide enough,
  so today never depends on color alone).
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
- Inline requirement feedback (password criteria) is compact: small type, two-column grid,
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

- **No entrance animations on app screens.** Fade-up reveals belong to the marketing site; the
  platform is a tool people open many times a day, so screens appear instantly. Motion is reserved
  for *feedback*: responses to a user action (a criteria check turning on, button press states),
  always behind `motion-safe:`.
- **Alerts appear instantly, no drop-in fade** (founder decision: a drop-in fade read as cheap and
  fired even on static banners that aren't feedback to any action). `ui/alert.tsx` has no entrance
  animation in its base class; this applies to every Alert everywhere, including conditional
  error/success/rate-limit notices, the same instant-appearance rule overlays follow.
- **Micro-motion stays under about 150ms**: the `@theme` animation tokens are
  fade-in 150ms / scale-in 120ms, and control transitions (buttons, inputs, chevrons) run at
  150ms. Longer durations are reserved for genuine progress/timer animation (progress bars,
  the rate-limit countdown), never for feedback; anything slower reads as lag.
- **Theme switching**: `ThemeToggle` cross-fades the page via the View Transitions API (skipped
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
| `--background` | `#FAFAFA` | `#141414` | page background (soft dark, not near-black) |
| `--foreground` | `#1A1A1A` | `#F5F5F4` | primary text |
| `--card` / `--popover` | `#FFFFFF` | `#1E1E1E` | elevated surfaces |
| `--muted` / `--secondary` | `#F0EFED` | `#292929` | tonal fills (sit ON page or card; must contrast with both) |
| `--accent` | `#E9E7E4` | `#333333` | hover tone (one step deeper/lighter) |
| `--input` | `#F0EFED` | `#292929` | **input resting fill** (inputs are borderless) |
| `--muted-foreground` | `#6B6B6B` | `#A6A6A6` | secondary text |
| `--primary` | `#D97706` | `#F59E0B` | Asetta amber |
| `--primary-hover` | `#B45309` | `#D97706` | primary button hover (darkens) |
| `--primary-foreground` | `#FFFFFF` | `#1A1A1A` | text on primary |
| `--destructive` | `#DC2626` | `#EF4444` | errors, deletes |
| `--success` | `#059669` | `#10B981` | success alerts, met criteria |
| `--border` | `#E5E5E5` | `#333333` | structural rules only (no decorative borders) |
| `--ring` | `#737373` | `#8F8F8F` | focus rings; neutral, at least 3:1 on every surface |

**Dark-mode elevation ramp**: four distinct steps, `#141414` page, `#1E1E1E` surface,
`#292929` fill, `#333333` hover. Soft (no near-black against mid-grey) but every adjacent pair
must remain visibly distinct: a fill must read against both the page AND a card (a tab pill
on a track of the same `#1E1E1E` once made the selection invisible). Interactive
selection states prefer the amber tint (`bg-primary/10 text-primary`) over surface swaps, which
stays visible in both themes by construction (`ThemePicker` swaps surfaces, with its own dark fill).

**Radius ladder** (no `--radius` indirection; the platform's existing scale):
`rounded-lg` (0.5rem) for controls (buttons, inputs), `rounded-xl` (1rem) for cards/tiles,
`rounded-2xl` (1.5rem) for large panels. The xl/2xl/3xl values are legacy overrides kept in
`@theme`.

**Corners are squircles** (founder call): `globals.css` sets `corner-shape: squircle` on every
element, so a `rounded-*` step needs nothing extra. Where the browser supports it, the same file
doubles each radius step, because a squircle cuts less off a corner than a circle of the same
radius; every other browser keeps plain rounded corners at the base values. `rounded-full` is
always a true circle or pill. CSS that writes its own `border-radius: 9999px` or `50%` also sets
`corner-shape: round` (`color-picker.css`). No clip-path, mask or library squircles: they cut off
focus rings and shadows. Emails and the landing site keep plain corners.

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
| `text-meta` | 13 / 14px | 400 | what supports the line above it: a course under its assessment, a date under "Due tomorrow", column labels, chips |
| `text-figure` | 22px | 600 | a number that is the point of its tile (the grade tiles) |
| `text-hero` | 56px | 600 | the auth brand panel and the 404, nowhere else |

- **One title per screen, and nothing on it is louder.** Counts, figures and the greeting stay under
  it. Below it the eye should find the groups, then the names, then their details.
- **A question is never quieter than its answer.** A form label is `text-body font-semibold`
  (`ui/label.tsx`), what is typed is `text-body` at 400, and both are the same size on every screen.
- **Lead with what the student came for.** In a row or a card the name comes first, then what it
  means for them ("Due tomorrow"), then the fact behind it (the date), in that order on the page and
  in the markup. Two lines of text beside each other never share a size, a weight and a color.
- **Step back with color before size.** Supporting text is `text-muted-foreground`; finished work
  keeps its size and turns muted. Nothing a student has to act on is `text-meta`.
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
- **Dropdown triggers show value + chevron only.** No leading glyph next to the current value
  (the semester switcher, the course picker and the filter triggers).
- **Selected menu items get a highlighted background, not a checkmark** (founder decision: a check
  costs an icon slot and a layout gutter for a state a tint communicates better). `DropdownMenuItem`
  accepts `data-selected`, styled `bg-primary/10 text-primary`, the same amber-tint recipe used for
  selection under "Theme tokens", never a plain `bg-accent` swap (indistinguishable from the item's
  own hover/focus state). Action items in the same menu (e.g. "Manage semesters") may keep one
  identifying icon.
- **Menu items are separated by a subtle gap** (`space-y-1` on `DropdownMenuContent`, defined in
  the primitive) so hover/selection tints read as discrete pills and never bleed into each other.
- Navigation icons live in the **mobile bottom nav only** (navigation aids, not decoration);
  desktop tabs are text-only underline tabs.
- Empty states show one icon by recipe (see "Tab panels & empty states").

### Theming rules

- **New code uses semantic tokens only**: `bg-background`, `text-foreground`,
  `text-muted-foreground`, `bg-primary`, `border-border`, `ring-ring`, etc. Never raw palette
  classes (`text-gray-600`, `bg-amber-100`) and never the legacy `light-*`/`dark-*` pairs.
- **Semantic tokens are CSS variables** defined once in `globals.css` for `:root` (light) and
  `.dark` (dark). Because tokens flip with the theme, new components need **no `dark:` variants**
  except for genuinely asymmetric cases (e.g. shadows that only exist in light mode).
- **Exact token values are locked** in the "Theme tokens" table. Brand anchor: Asetta amber
  (`#D97706` light, `#F59E0B` dark) as `--primary`.
- **No legacy styling.** The old `light-*`/`dark-*` token families and the `.btn-*`/`.input`/
  `.form-*`/`.card*`/`.badge*`/`.modal-*` utilities no longer exist; reintroducing any of them is
  a regression. Reach for a semantic token or a `ui/` primitive. What `globals.css` holds is
  intentional: semantic tokens, the type roles, the radius/shadow/font/animation `@theme` scales,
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
- Touch targets at least 44px on mobile.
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
`ThemeToggle` is on auth pages only; inside the app, theme lives ONLY in Settings, Display
(the Light/Dark/System selector), not in the header or user menu. Theme is a set-and-forget
preference, not a daily control.

**Selector pattern** (founder decision): context switchers (semester, and future
course/term pickers) are a single dropdown control: current value + options, the selected one
tinted per "Icons" (no checkmark), + related actions (add/manage) in one menu. No pill rows with
satellite icon buttons.
Context-switcher state derives from the URL: the active semester is the `[semester]` route
segment (first semester when absent), switching is just a `router.push`, and selection state is
never duplicated into component state (duplicating it caused a flicker on switch).

### The chrome

- **One bar anchors the app** on `bg-background` (no chrome surface; tone separation), inside
  the `max-w-7xl` container: greeting · semester switcher · spacer · primary "Add assessment"
  CTA · user menu (avatar + chevron). No in-app branding: the wordmark lives on auth pages
  only (founder decision; the marketing site owns the brand).
- **The greeting is body text** (`font-medium`), one line, the student's first name, computed at
  render (no timers), with a hidden-on-mobile ` · {date}` suffix in muted. It is the bar's, never
  the screen's title, and it gives way first when the bar is narrow.
- **Desktop tabs are text-only underline tabs**: inactive `text-muted-foreground font-medium`,
  active `text-foreground font-semibold` + 2px `border-primary` underline (the amber selection
  language, not a decorative border). `role="tablist"`, `min-h-11` targets.
- **Mobile navigation is a fixed bottom bar**: 4 items, `size-5` icon over a `text-meta` label,
  active `text-primary`; surface `bg-card shadow-soft` with `pb-safe`, z-40 (below the overlay
  recipe's z-150). Content keeps matching bottom padding (`pb-24`) so nothing hides behind it.
- **Actions never pose as navigation**: "Add" is the chrome's primary CTA, not a fifth tab.
- **The statistics are one quiet strip** (Settings turns them on): six counts on one card, the label
  in `text-meta`, the number in `text-item`, so they never outrank the tab's title.
- **Chrome spacing**: the content wrapper under the bar uses `pt-2` so the bar and tab row read
  as one chrome unit; content below separates with `mt-6` steps. Safe-area top offset lives on
  the header (`mt-safe`), not the content wrapper.

### Assessments table

- **The list reads in the order a student asks** (`AssessmentRow`): what it is (the name, its course
  under it), when it is due, then its weight, status and actions. The due column leads with what the
  date means ("Due tomorrow", tinted by `urgencyTextClass`) and puts the date under it.
- **"To do" comes before "Done"** (`groupByProgress`): open work soonest first, then finished work
  latest first, its names and dates muted.
- **One grid template, three consumers.** The desktop column tracks live in
  `tables/assessments/tableGrid.ts` (`assessmentGridClass(showWeight)`); the group headers, read
  rows and edit rows must all consume it. Never re-declare columns, or labels drift off their data.
  Columns: checkbox · task · due · (weight) · status · actions. Only the first group's header names
  them (`GroupHeader`); the actions column has no label, and weight is right-aligned `tabular-nums`.
- **Where every row is in one course, the rows don't repeat it** (`isOneCourse`).
- Rows are tonal cards (`rounded-xl bg-secondary/50`), `p-4` on phones, tightened to `lg:py-3` on
  desktop. On phones everything in a card shares its left edge: the checkbox sits by the menu.
- **A date in a list comes from `formatDue`** (`utils/dateUtils.ts`): no year when it is this year's.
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
- **The filter groups by what is left to do** (the founder's call): "To do" is Not started and
  In progress, "Done" is Submitted and Missed, so a missed assessment never clutters the to-do
  list and no filter called "Submitted" lists a Missed one (the stats bar's Submitted counts
  Submitted only). The rule is `matchesAssessmentFilter` (`utils/semesterAssessments.ts`); the
  stored keys (`not_submitted`, `submitted`) are older than the labels and stay, so a student's
  saved filter carries over.
- **The course-filtered view titles the panel with a breadcrumb**: "Courses / {course}" as the
  `PanelHeader` title; the parent crumb is a muted text button (`text-muted-foreground
  hover:text-foreground`) that navigates back, the current name truncates. No separate back
  row; `PanelHeader.title` accepts a ReactNode for exactly this.
- **Urgency labels and tints come from `utils/urgency.ts`** (`daysUntilLabel`,
  `urgencyTextClass`), shared with the course cards; never re-derive the thresholds (3 days or less
  destructive, 7 or less primary, else neutral).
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
  assessment without a usable date (unreadable, impossible, or a day and month that could swap)
  is kept with `needsReview: true`, dated the uploader's local today (the upload form sends
  it; the server never uses its own UTC day). A flagged row shows "Check the due date"
  (`NEEDS_REVIEW_LABEL` in `utils/urgency.ts`) in place of the urgency label, is never a course's
  next deadline and gets no reminder; saving the row's edit clears the flag.

### Course cards

- A course card is a tonal card (`rounded-xl bg-secondary/50 p-5`, hover `bg-accent`,
  keyboard-activatable) with exactly one emphasized element: the course name (`text-heading`,
  `line-clamp-2`), with a rename pencil that appears on card hover/focus.
- **A card with its editor open is not a navigation surface**: its click/key
  handlers bail while editing. This also swallows the click browsers synthesize ON the card
  (nearest common ancestor of press and release) when a drag starting inside the non-portaled
  color popover is released over the card; `stopPropagation` inside the editor cannot catch
  that click because it never bubbles through the editor.
- Under the name, what's next: the assignment (`font-medium`, truncated), then its urgency and date
  in `text-meta`. With nothing upcoming: `text-success` "All done" when nothing is pending, else a
  muted "Nothing due next".
- Last, a **quiet completion meter**: a full-width `h-1.5` rounded track (`bg-foreground/10`) filled
  `bg-primary` (or `bg-success` at 100%; completion is not a grade, so no red), over "{done} of
  {total} completed" and "{n}%" in `text-meta`.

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
  variants: `field` (filled-input look: `bg-input` control with a `size-4 rounded-sm` swatch
  + mono hex text, tonal hover) and `swatch` (compact square for dense rows). **No scaling
  hover effects anywhere** (transform motion on hover reads as jitter; the
  same reason the popover has no entrance animation). Instant-apply: drags commit debounced
  (~400ms, one Firestore write per gesture), presets and valid hex entry commit immediately,
  closing or unmounting flushes any pending commit; failures surface an inline destructive
  alert. **Never a native OS color input.** While the popover is open the trigger echoes the
  live draft (the preview must never lag a drag; only the Firestore commit is debounced).
  Duplicate colors across courses are allowed by design (founder call).
- **Scope (founder call)**: colors appear only as the dot beside course names.
  Deliberately not in the Calendar tab, notification emails, or the ICS export; no
  per-assessment colors; no color field on the Add assessment form (new courses get the hash
  default).
- **Popovers inside blur-scoped editors render without a portal**, so the editor's `relatedTarget`
  containment check keeps working, and the popover stops Escape propagation, so Escape closes the
  popover, not its host editor. (In general: an editor that submits on blur scopes the check to its
  whole container, and inline pick targets either stay inside that container or never take focus.)
  **The editor container itself is `tabIndex={-1}`**: Safari and Firefox on macOS never focus a
  clicked button; they move focus to its nearest focusable ancestor. Inside a keyboard-activatable
  card that ancestor was the card, so clicking the picker trigger closed the editor on Mac only.

### Tab panels & empty states

- **Every tab renders inside a uniform panel** (`p-4`, `sm:p-6`) and opens with `ui/PanelHeader`
  (`{ title, actions? }`): the screen's one `text-title` line, no subtitles (subtitles made header
  heights inconsistent), on a fixed 40px line so its position is the same on every tab.
- **The calendar's title is its month**, with the arrows beside it; the tab already says "Calendar".
  A day's entry is the assessment's name, with a time only when it isn't 11:59 PM. On phones a day
  shows a dot per assessment, because a name can't fit, and a tap opens the day's list.
- **The Add tab names its two ways in** ("From a course outline", "One at a time") as headings, and
  shows "Extract assessments" only once a file is picked.
- **Empty states are `ui/EmptyState`, never hand-rolled**: a `size-5` lucide icon (passed as the
  component, sized by the recipe) centered in a `size-10` `bg-secondary` circle with
  `text-muted-foreground`, a `text-item` title, one supporting sentence (`max-w-md`),
  optional single action, `py-12` (callers pass no padding overrides).
- **Empty-state copy formula**: "No {things} yet" for true-empty (or a state description like
  "No semester selected"); "No {things} found" ONLY when items exist but a filter matched
  nothing; sentence case, one supporting sentence, at most one action.

### Settings page

- One `max-w-2xl` column of titled groups (Profile, Display, Email reminders, Account) on a single
  scroll. No tab bar. A group is an `h2` over one card (`SettingsSection`) whose rows are divided by
  hairlines (`SettingsRow`: label and description on the left, control on the right; a field or menu
  drops under its label on phones). Never a tinted card inside that card, and no explainer under a
  group's title: the rows explain themselves.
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
- Subpages render the slim bar (no semester switcher, no CTA; the greeting stays) plus their
  own in-page `text-title` ("Settings").
  Subpages never show the mobile bottom nav.

### Scrollbars

- **The browser's own scrolling, one look on every desktop OS, no JS** (founder call). `globals.css`
  is the only place scrollbars are styled: a 10px bar with a rounded 6px thumb (`--muted-foreground`
  at 35%, 60% on hover) on a clear track, no arrow buttons. Chromium and Safari draw it from
  `::-webkit-scrollbar` (under `pointer: fine`); Firefox gets `scrollbar-width: thin` in the same
  color. Touch screens keep their native overlay scrollbars. No scrollbar libraries and no
  per-component scrollbar CSS. The landing site uses the same recipe in its own palette (stone-500);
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
  `max-w-sm rounded-2xl bg-card shadow-lg`; header row = `text-heading` title + ghost X;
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
- Lists inside overlays sit on a `bg-secondary/50 rounded-xl` tonal container, rows on the shared
  row-hover recipe (`hover:bg-accent/50`) with ghost icon actions (pencil/trash), "Current"/status
  chips as `bg-primary/10 text-primary` pills. Read-only status chips reuse `statusTintClasses`
  exported from `StatusSelect`; never re-derive the tint mapping.
- Confirmation dialogs are `common/ConfirmationModal` (recipe panel, ghost Cancel + filled
  confirm; `variant="danger"` maps to the destructive button). No decorative icons in
  confirmations.
- Modals that must escape a legacy stacking context (`ExtractionSuccessModal`,
  `ApiLimitReachedModal`) portal to `document.body`; recipe `z-150` still applies.
- Content-listing overlays (e.g. `DayDetailModal`) may widen to `max-w-md`; `max-w-sm` is the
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
  (Apple Mail) and the Apple data-detector reset. Colors are the theme tokens: light inline, dark
  in the media query. Light/dark follows the reader's mail app, never the Asetta theme setting
  (the Gmail apps invert on their own; Gmail web is always light).
- **Type**: Manrope (loaded from Google Fonts, Outlook guarded) first in a system stack; Apple
  Mail and iOS Mail show it, Gmail and Outlook never load web fonts and fall back. Email has its own
  sizes: 20px heading, 16px assessment name, 14px body, 12px footer.
- **Logo**: `public/images/email-logo.png`, the mark in `--primary` amber on transparent, 84px
  shown at 28px beside the live-text wordmark (Gmail doesn't render SVG). Regenerate it from
  `Asetta_Logo.svg` if the mark changes.
- **Escape every user value** with `utils/escapeHtml.ts` in HTML; collapse whitespace in
  subjects. The welcome email carries the account name only for a verified address.
- **Preview before sending**: `npm run dev:web`, then open `/api/dev/email-preview` (404 outside
  development; `format=text` shows the subject and plain text). Test sends go to the founder's
  own address only.
