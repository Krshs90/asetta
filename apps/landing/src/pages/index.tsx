import ButtonLink from "@/components/Button";
import Container from "@/components/Container";
import CTAPanel from "@/components/CTAPanel";
import GradeDemo from "@/components/GradeDemo";
import HeroShowcase from "@/components/HeroShowcase";
import Layout from "@/components/Layout";
import OutlineDemo from "@/components/OutlineDemo";
import ProductShot from "@/components/ProductShot";
import SectionHeading from "@/components/SectionHeading";
import TextLink from "@/components/TextLink";
import { REGISTER_URL, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";
import { application, organization, website } from "@/lib/structuredData";

const WEEK_FACTS = [
  { title: "Email reminders", text: "Before anything is due, at about 9:30 AM your time." },
  { title: "Your calendar", text: "Export to Google Calendar, Outlook or Apple Calendar." },
  { title: "Nothing to install", text: "It runs in your browser, on any phone or laptop." },
];

/**
 * One line of sight: the headline, one action, the product. Then each section is a heading and
 * one line over the visual that proves it, so the eye goes heading, visual, next heading.
 */
export default function LandingPage() {
  return (
    <Layout
      title={SITE_TITLE}
      description={SITE_DESCRIPTION}
      path="/"
      jsonLd={[organization, website, application]}
    >
      <section aria-labelledby="hero-title" className="pt-16 pb-24 md:pt-28 md:pb-32">
        <Container className="text-center">
          <h1
            id="hero-title"
            className="mx-auto max-w-4xl text-[clamp(2.75rem,1.5rem+4.8vw,5.5rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance text-ink"
          >
            {/* A block per sentence, so a phone balances each one instead of leaving "need."
                alone on a line */}
            <span className="block">Know what&apos;s due.</span>
            <span className="block">Know what you need.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-balance text-muted md:text-xl">
            Upload your course outlines. Asetta tracks every deadline and grade, and shows what you
            need on the rest.
          </p>
          <ButtonLink
            href={REGISTER_URL}
            size="lg"
            withArrow
            trackLabel="Try Asetta - Hero"
            className="mt-9"
          >
            Try Asetta
          </ButtonLink>
          <p className="mt-4 text-[15px] text-muted">Free for students.</p>
        </Container>
        <Container className="mt-16 md:mt-20">
          <HeroShowcase />
        </Container>
      </section>

      <section aria-labelledby="outline-title" className="bg-surface py-24 md:py-32">
        <Container>
          <SectionHeading
            id="outline-title"
            align="center"
            title="Your course outline does the setup."
            lead="Drop in the PDF. Every assessment comes back with its date and weight, ready to check."
          />
          <div className="mt-14 md:mt-20">
            <OutlineDemo />
          </div>
        </Container>
      </section>

      <section aria-labelledby="grade-title" className="py-24 md:py-32">
        <Container>
          <SectionHeading
            id="grade-title"
            align="center"
            title="Know what you need on your final."
            lead="Change a mark or the target, and see what the rest of the course needs."
          />
          <div className="mx-auto mt-14 max-w-2xl md:mt-20">
            <GradeDemo />
            <p className="mt-6 text-center text-[17px] text-muted">
              Only need the final?{" "}
              <TextLink href="/final-grade-calculator">Try the grade calculator</TextLink>
            </p>
          </div>
        </Container>
      </section>

      <section aria-labelledby="week-title" className="pb-24 md:pb-32">
        <Container>
          <SectionHeading
            id="week-title"
            align="center"
            title="See the week before it arrives."
            lead="What's due in the next seven days, on your phone between classes."
          />
          <div className="mt-14 flex justify-center gap-4 overflow-hidden rounded-panel bg-amber-tint px-6 pt-10 sm:gap-8 md:mt-20 md:pt-16">
            <ProductShot
              shot="phoneOverview"
              alt="Asetta on a phone: one overdue assignment and the week ahead, with a midterm on Tuesday."
              sizes="(min-width: 640px) 304px, 70vw"
              crop="390 / 640"
              className="w-full max-w-[19rem] rounded-b-none"
            />
            <ProductShot
              shot="phoneCalendar"
              alt="The calendar on a phone, with a dot on each day something is due."
              sizes="304px"
              crop="390 / 640"
              className="w-full max-w-[19rem] rounded-b-none max-sm:hidden"
            />
          </div>
          <ul className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-8 text-center sm:grid-cols-3">
            {WEEK_FACTS.map((fact) => (
              <li key={fact.title}>
                <h3 className="font-semibold text-ink">{fact.title}</h3>
                <p className="mt-1.5 text-[17px] leading-relaxed text-balance text-muted">
                  {fact.text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <CTAPanel title="Set up your term with one upload." trackLabel="Try Asetta - Home CTA" />
    </Layout>
  );
}
