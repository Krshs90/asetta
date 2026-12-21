# CLAUDE.md

Guidance for Claude Code in `apps/landing`, the marketing site at www.asetta.me. Commands, the verification loop, git and the writing rules are in the root `CLAUDE.md`; env vars and deploys in `docs/ops.md`.

## What it is

The marketing site for Asetta, a free academic planner for students: assessment tracking, deadlines and grade calculation. Every sign-up and login goes to the platform (`APP_URL` in `src/lib/site.ts`).

## Stack

- **Framework**: Next.js 16 (Pages Router, Turbopack) with React 19. `next`, `eslint-config-next` and `@next/third-parties` stay on `~16.3.8`, because 16.4.0 breaks dev (`docs/ops.md`, "Pins to know"). `agentRules: false` in `next.config.ts` stops `next dev` writing an `AGENTS.md`; the agent rules are the root `CLAUDE.md`.
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4, CSS-first config via `@theme` in `src/styles/globals.css` (there is **no** `tailwind.config.ts`)
- **Motion**: CSS only (no animation library); see "Motion" below. Smooth scrolling is Lenis (`lib/smoothScroll.ts`)
- **Email**: Nodemailer for the contact form
- **Fonts**: Manrope, the platform's face, via `next/font` (CSS variable `--font-manrope`, inlined into `--font-sans` with `@theme inline`, because the variable exists only on the app's wrapper, not on `:root`)
- **Analytics**: Google Analytics 4 via `@next/third-parties`
- **Lint and format**: ESLint flat config (`npm run lint -w apps/landing`); Prettier with printWidth 100 (`npm run format -w apps/landing` writes fixes; `.md` files and `public/` are ignored)

## Structure

- **`src/lib/`** holds the data and copy: `site.ts` is the single source of URLs (`SITE_URL` for canonical links, `APP_URL` and the auth URLs), the tagline, default meta strings, header nav (`NAV_LINKS`), footer groups (`FOOTER_LINK_GROUPS`) and the sitemap's pages (`SITEMAP_PATHS`), and `next.config.ts` imports the auth URLs from it; `faq.ts` the FAQ (the FAQ page lists every question, the home page `HOME_FAQS`); `grades.ts` the grade arithmetic behind the home page's demo and the calculator, matching the platform's; `structuredData.ts` the schema.org data (organization, website, the app, breadcrumbs, FAQ); `smoothScroll.ts` the one Lenis instance, started in `_app` and paused while an overlay locks the page; `contact.ts` the contact form's POST contract (`website` is the honeypot); `rateLimit.ts` the contact route's per-IP limiter (per function instance, so no hard cap; `docs/ops.md`, "Limits"); `utils.ts` the `cn()` helper.
- **`src/components/`**: `Layout` wraps every page (title, description, canonical URL, link-preview tags, structured data, the skip link, the fixed `Header`, `Footer`) and every page passes its `path`; `Container` is the page frame; `ButtonLink` and `Button` are the only buttons; `TextLink` the inline link; `PageHero` and `SectionHeading` the heading blocks; `ProductShot` frames a screenshot (`SHOTS` lists them); `HeroShowcase` the home hero's question tabs; `OutlineDemo` the outline-to-assessments illustration; `GradeDemo` the working grade summary; `PercentField` the demo's and calculator's field; `FaqList` the questions; `CTAPanel` the closing call to action on every page; `LegalPage` the legal page shell (pages pass `sections`, the shell builds the table of contents); `icons.tsx` every shared SVG icon.
- **`src/hooks/useScrollLock.ts`** stops the page scrolling behind an overlay (the mobile menu). It is an identical copy of the platform's hook (the apps share no code), so change both together, and keep Lenis out of it: the overlay calls `pauseSmoothScroll` beside it. Never set `overflow` on `body` or `html` by hand.
- **`src/pages/`**: `index` (the hero and its tabs, the outline, the grade demo, the week ahead on phones, CTA), `features` (a section per feature, each with an anchor the top links jump to), `final-grade-calculator` (a free calculator, no account), `faq`, `about` (the founder's note, then the link to the source; the former `/story` and `/founders-note` redirect here), `contact` (form with inline errors and the honeypot), `privacy`, `terms`, `404`, `sitemap.xml` (built from `SITEMAP_PATHS`), and `api/contact.ts` (a filled honeypot gets the usual 200 and nothing is sent; 5 valid submissions per IP per hour, then 429 with `Retry-After`). `public/robots.txt` points at the sitemap.
- **Screenshots**: `public/images/product/` holds captures of the platform with a sample term (2x desktop at 1440 x 1000, 3x phone at 390 x 844), and `public/og.png` the 1200 x 630 link preview. How to retake them: `docs/ops.md`, "Marketing screenshots".
- **Redirects** (`next.config.ts`): `/login` and `/register` to the platform; `/story` and `/founders-note` to `/about`; `/pricing` to `/` (all permanent).

## Rules

- Content and copy live in `src/lib/` data files or page JSX; components stay copy-free where practical.
- Every CTA goes through `ButtonLink`; URLs come from `src/lib/site.ts`. Native buttons use `Button` from `Button.tsx`; never hand-roll button class strings.
- Page widths and gutters come from `Container`; never hand-roll them. Text inside sets its own measure (`max-w-2xl` for a lead, about 70 characters for long reading).
- Add nav and footer entries in `site.ts`, not in components. There is no "Home" link; the logo links home. A new page also goes in `SITEMAP_PATHS`, passes `path` to `Layout`, and gets `breadcrumbs(...)` in its structured data.
- Structured data states only what is true of Asetta: free, a web app, its pages and questions. No ratings, reviews, user counts or prices beyond free.
- New SVG icons go in `src/components/icons.tsx`, never inline in a component.
- `CTAPanel` sits directly under page content, **outside** any narrower content container.
- Legal pages define a `SECTIONS: LegalSectionData[]` array and use the `LegalPage` primitives (`BulletList`, `Callout`, `QuickSummary`, `EmailContactCard`); every box on them is a neutral `surface`.
- Analytics: GA4 Enhanced Measurement tracks page views, client-side route changes included. Never add manual page-view tracking; `src/utils/analytics.ts` covers CTA clicks and form submissions only.

## Design system (the platform's, for a page to read)

The site wears the platform's light theme (`apps/web/standards.md`, "Theme tokens" and "Corners"), so the page a student reads about and the app they open are one product. Light theme only.

- **Tokens** (`globals.css`, `@theme`; Tailwind's palette is turned off): `ink` and `muted` text; grounds from the page out, `page` (white), `surface` (bands, frames, the footer), `fill` (filled cards and fields), `hover`; `line` for structural rules only; `ring` for focus; `amber` (the fill), `amber-hover`, `amber-text` (amber as text, AA on white) and `amber-tint` (the platform's sidebar tone: the closing panel, the phone frames, a highlight); `success-text`, `warning-text`, `destructive-text` for meaning, never taste. Values are the platform's; change them together.
- **Amber** appears only on the primary button, the logo, a link's hover, the bullet dots, and the tinted panels. Headings are solid `ink` with no colored words. No gradients, glows, badges or pills.
- **Corners**: the platform's squircles. A role per thing: `rounded-control` (buttons, fields, tabs), `rounded-card` (a box inside a panel), `rounded-panel` (a panel, a band's block, a product frame), `rounded-mark` (small tags), `rounded-full` (true circles). Never a Tailwind radius.
- **Surfaces, no outlines**: sections alternate `page` and `surface` bands; cards take the opposite tone of their band, borderless. A product frame is the one exception: a faint `ring-black/[0.06]` and `shadow-frame`, so a white app reads against a white page. Fields are filled (`fill`), lifting to white with a thin `ring` outline on focus; an invalid field shows a `destructive-text` outline and its message under it.
- **Layout**: one grid, `max-w-7xl` with `px-6 lg:px-10`, the header's too, so every left edge lines up with the logo. Pages to read and act on share one centered axis: the hero, each section's heading (`SectionHeading` with `align="center"`), the visual under it, the closing panel. Documents (legal) and forms (contact) stay left-aligned. Sections `py-24 md:py-32`; heading to visual `mt-14 md:mt-20`.
- **Flow and hierarchy**: each section is a heading, one line, and one visual that proves it, so the eye moves heading, visual, next heading. A lead is one sentence; no bullet lists beside screenshots; no limits or numbers a visitor can't use (file sizes, daily caps). If a section needs a paragraph to explain itself, it needs a better visual instead.
- **Typography**: Manrope. The home hero is fluid (`clamp`, up to 84px, tracking -0.04em) in two sentences; page titles and section headings are fluid too (`PageHero`, `SectionHeading`), semibold, tight tracking, `text-balance`, sentence case. Body and leads are 17 to 20px in `muted`; small text (15px) only for captions and meta. Never `font-bold`.
- **Voice**: plain and quiet. Free for students is stated where it matters, once a section at most. No salesy qualifiers. There is no pricing page.
- **Tagline**: "Know what's due. Know what you need." (`TAGLINE`) is the single brand line: the home hero, the footer, the default title, the platform's sign-in panel. Don't add other slogans; "Know what you need on your final." heads the grade section and is not a second tagline.
- **Proof, not claims**: show the product. Screenshots are real captures of a sample term and say so ("Screens from the app, with a sample term."); the outline and the grade demo are labeled examples. Never invent testimonials, counts or features (`PRODUCT.md`).
- **Header**: fixed, full-bleed white, a soft shadow (not a border) once the page scrolls; the logo and the pages on the left, one "Try Asetta" on the right, phones included. Log in is in the footer and on the sign-up page. Below `md` the pages move into a full-height sheet.
- **Footer**: the logo and tagline, three groups (Product with Log in, Company with the source code, Legal), then one line over a hairline: the copyright and LinkedIn.
- **Buttons**: one `primary` action per block, at most beside a `ghost` text link with an arrow. The primary label is "Try Asetta" everywhere, with "Free for students." under it where it closes a block (analytics `trackLabel`s stay page-specific).
- **Motion**: one authored moment, the hero tabs' cross-fade, plus color changes on hover and the arrow's nudge; the mobile menu fades in. Lenis smooths the scroll (off under `prefers-reduced-motion`, where the browser's instant scroll stays; anchors land below the header through `scroll-padding-top`, which Lenis reads, so never give it an offset of its own). Everything is visible by default, and movement sits behind `motion-safe:`. No scroll reveals.
- **CSS utilities** (`globals.css`): `.pt-page` (fixed-header offset, notch included), `.pt-safe-only`, `.filter-amber` (tints the SVG logo). `html` has `scroll-padding-top`, so anchors and focused fields stop below the header.
- **Scrollbars**: the platform's recipe ("Scrollbars" in `apps/web/standards.md`) in the `muted` color. The fixed header uses `right-[var(--scroll-lock-strip,0px)]` instead of `inset-x-0`, so it keeps its width while an overlay locks the page.

## SEO

- Every page has its own title ("{Page} | Asetta"), a description that says what is on it, a canonical URL on `SITE_URL`, Open Graph and Twitter tags with `og.png`, and schema.org data (`structuredData.ts`). Home: organization, website, the web app, its FAQ. The calculator: the web app and its FAQ. The FAQ: every question. Every inner page: its breadcrumbs.
- `/sitemap.xml` lists `SITEMAP_PATHS`; `robots.txt` allows everything but `/api/`. The 404 is `noindex`.
- One `h1` per page, headings in order, and real links in the header and footer: they are what search engines read to list a site's pages under its name (sitelinks), which Google decides on its own.

## Content

Asetta is positioned as a free planner for post-secondary students: the course outline upload (AI extraction), the overview, grades and targets, the assessments list, the calendar with export, email reminders, and the phone. Copy is concise and in sentence case; every CTA leads to the platform.

The legal pages reflect that Asetta is operated from Ontario, Canada: PIPEDA compliance, breach notification, cross-border (US) data storage, age eligibility (13+), termination, and Ontario governing law and venue. Have a lawyer review them before relying on them.
