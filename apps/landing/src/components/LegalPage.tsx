import Container from "./Container";
import Layout from "./Layout";
import TextLink from "./TextLink";
import { breadcrumbs } from "@/lib/structuredData";

/** Anchor id for a section title, shared by LegalSection and the TOC. */
function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Bulleted list with a quiet dot marker, used throughout the legal pages. */
export function BulletList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-3">
          <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-muted" aria-hidden />
          <span className="text-ink">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Neutral note box (e.g. AI accuracy notice, legal basis explanations). */
export function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-card bg-surface p-5">
      <p className="mb-2 font-semibold text-ink">{title}</p>
      <div className="space-y-2 text-base leading-relaxed text-muted">{children}</div>
    </div>
  );
}

/** A titled block of legal copy; pages declare these in a SECTIONS array. */
export interface LegalSectionData {
  title: string;
  body: React.ReactNode;
}

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section id={slugify(title)} className="mb-12 last:mb-0">
      <h2 className="mb-4 text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
        {title}
      </h2>
      <div className="space-y-4 text-[17px] leading-relaxed text-ink">{children}</div>
    </section>
  );
}

interface SummaryEntry {
  heading: string;
  text: string;
}

/** "Quick summary" box at the top of each legal page; entries split into two columns. */
export function QuickSummary({ entries }: { entries: SummaryEntry[] }) {
  const midpoint = Math.ceil(entries.length / 2);
  const columns = [entries.slice(0, midpoint), entries.slice(midpoint)];

  return (
    <div className="mb-12 rounded-panel bg-surface p-6 md:p-8">
      <h2 className="mb-4 text-xl font-semibold text-ink">Quick summary</h2>
      <div className="grid gap-6 text-[15px] md:grid-cols-2">
        {columns.map((column, index) => (
          <div key={index} className="space-y-3">
            {column.map((entry) => (
              <div key={entry.heading}>
                <h3 className="mb-1 font-semibold text-ink">{entry.heading}</h3>
                <p className="text-muted">{entry.text}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mailto card used in the contact sections of both legal pages. */
export function EmailContactCard({ email, caption }: { email: string; caption: string }) {
  return (
    <div className="rounded-card bg-surface p-5">
      <TextLink href={`mailto:${email}`}>{email}</TextLink>
      <p className="mt-1.5 text-[15px] text-muted">{caption}</p>
    </div>
  );
}

interface LegalPageProps {
  metaTitle: string;
  metaDescription: string;
  /** The page's path, for its canonical URL. */
  path: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  /** The page's sections, in order; the "On this page" sidebar derives from their titles. */
  sections: LegalSectionData[];
  /** Rendered above the sections (e.g. the QuickSummary box). */
  children?: React.ReactNode;
}

/** Document-style shell for the Privacy Policy and Terms of Service pages. */
export default function LegalPage({
  metaTitle,
  metaDescription,
  path,
  title,
  subtitle,
  lastUpdated,
  sections,
  children,
}: LegalPageProps) {
  return (
    <Layout
      title={metaTitle}
      description={metaDescription}
      path={path}
      jsonLd={[breadcrumbs(title, path)]}
    >
      <Container className="pt-16 pb-24 md:pt-24 md:pb-32">
        <header className="max-w-3xl">
          <h1 className="text-[clamp(2.5rem,1.7rem+3vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink">
            {title}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-pretty text-muted">{subtitle}</p>
          <p className="mt-4 text-[15px] text-muted">Last updated: {lastUpdated}</p>
        </header>

        <div className="mt-12 md:mt-16 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-24">
              <h2 className="text-[15px] font-semibold text-ink">On this page</h2>
              <ul className="mt-3 space-y-2.5">
                {sections.map((section) => (
                  <li key={section.title}>
                    <a
                      href={`#${slugify(section.title)}`}
                      className="text-[15px] leading-snug text-muted transition-colors duration-150 hover:text-ink"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* About 70 characters a line at this size, a comfortable measure for long reading */}
          <div className="max-w-[40rem]">
            {children}
            {sections.map((section) => (
              <LegalSection key={section.title} title={section.title}>
                {section.body}
              </LegalSection>
            ))}
          </div>
        </div>
      </Container>
    </Layout>
  );
}
