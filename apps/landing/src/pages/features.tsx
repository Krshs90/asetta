import Container from "@/components/Container";
import CTAPanel from "@/components/CTAPanel";
import Layout from "@/components/Layout";
import OutlineDemo from "@/components/OutlineDemo";
import PageHero from "@/components/PageHero";
import ProductShot, { type ShotName } from "@/components/ProductShot";
import SectionHeading from "@/components/SectionHeading";
import { breadcrumbs } from "@/lib/structuredData";
import { cn } from "@/lib/utils";

interface Feature {
  id: string;
  /** Its name in the page's jump links. */
  label: string;
  title: string;
  lead: string;
  /** The desktop capture, or two phone captures side by side. */
  shots: { name: ShotName; alt: string }[];
}

const FEATURES: Feature[] = [
  {
    id: "overview",
    label: "Overview",
    title: "Open to what needs you.",
    lead: "What's overdue, the week ahead, and every course against its target, on one page.",
    shots: [
      {
        name: "overview",
        alt: "The Overview: one overdue assignment, the week ahead, each course against its target, and the workload by week.",
      },
    ],
  },
  {
    id: "grades",
    label: "Grades",
    title: "Every grade, and what it still needs.",
    lead: "Each course shows its grade so far and the average you need on what's left.",
    shots: [
      {
        name: "course",
        alt: "A course page: an 85% grade, 85% needed on what's left, and each assessment with its status, weight and mark.",
      },
    ],
  },
  {
    id: "assessments",
    label: "Assessments",
    title: "One list for the whole semester.",
    lead: "Search it, filter it, and keep notes on every assessment.",
    shots: [
      {
        name: "assessments",
        alt: "The assessments list, with each assessment's course, due date, weight, status and notes.",
      },
    ],
  },
  {
    id: "calendar",
    label: "Calendar",
    title: "A calendar that fills itself in.",
    lead: "Every due date on its day, ready to export to the calendar you already use.",
    shots: [
      {
        name: "calendar",
        alt: "The calendar for October, with assessments on their due days.",
      },
    ],
  },
  {
    id: "phone",
    label: "On your phone",
    title: "Made for the quick check.",
    lead: "Nothing to install: open it in your phone's browser between classes.",
    shots: [
      {
        name: "phoneOverview",
        alt: "The Overview on a phone, with the week ahead.",
      },
      {
        name: "phoneCourse",
        alt: "A course page on a phone, with the grade summary.",
      },
    ],
  },
];

function FeatureSection({ feature, index }: { feature: Feature; index: number }) {
  const phone = feature.shots.length > 1;
  return (
    <section
      id={feature.id}
      aria-labelledby={`${feature.id}-title`}
      className={cn("py-24 md:py-32", index % 2 === 0 && "bg-surface")}
    >
      <Container>
        <SectionHeading
          id={`${feature.id}-title`}
          align="center"
          title={feature.title}
          lead={feature.lead}
        />
        <div
          className={cn(
            "mt-14 md:mt-20",
            phone &&
              "flex justify-center gap-4 overflow-hidden rounded-panel bg-amber-tint px-6 pt-10 sm:gap-8 md:pt-16",
          )}
        >
          {feature.shots.map((shot, shotIndex) => (
            <ProductShot
              key={shot.name}
              shot={shot.name}
              alt={shot.alt}
              sizes={phone ? "(min-width: 640px) 304px, 70vw" : "(min-width: 1280px) 1200px, 100vw"}
              crop={phone ? "390 / 640" : undefined}
              className={cn(
                phone && "w-full max-w-[19rem] rounded-b-none",
                phone && shotIndex > 0 && "max-sm:hidden",
              )}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

export default function FeaturesPage() {
  return (
    <Layout
      title="Features | Asetta"
      description="Course outline upload, an overview of what's next, grades and targets, one list of every assessment, a calendar with export, and email reminders. Everything Asetta does for students."
      path="/features"
      jsonLd={[breadcrumbs("Features", "/features")]}
    >
      <PageHero
        title="From the first outline to the last exam."
        subtitle="Everything Asetta does with your term, one screen at a time."
      >
        <nav aria-label="On this page" className="mt-10">
          <ul className="flex flex-wrap justify-center gap-2">
            {[{ id: "outline-upload", label: "Outline upload" }, ...FEATURES].map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="inline-flex h-10 items-center rounded-control bg-fill px-4 text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-hover"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <section
        id="outline-upload"
        aria-labelledby="outline-upload-title"
        className="pb-24 md:pb-32"
      >
        <Container>
          <SectionHeading
            id="outline-upload-title"
            align="center"
            title="Upload an outline. Get every assessment."
            lead="Its dates, times and weights come back ready to check, and anything unclear is flagged."
          />
          <div className="mt-14 md:mt-20">
            <OutlineDemo />
          </div>
        </Container>
      </section>

      {FEATURES.map((feature, index) => (
        <FeatureSection key={feature.id} feature={feature} index={index} />
      ))}

      <div className="pt-24 md:pt-32">
        <CTAPanel title="See it with your own courses." trackLabel="Try Asetta - Features CTA" />
      </div>
    </Layout>
  );
}
