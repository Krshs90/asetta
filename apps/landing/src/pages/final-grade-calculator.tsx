import { useId, useState } from "react";
import Container from "@/components/Container";
import CTAPanel from "@/components/CTAPanel";
import FaqList from "@/components/FaqList";
import Layout from "@/components/Layout";
import PageHero from "@/components/PageHero";
import PercentField from "@/components/PercentField";
import ProductShot from "@/components/ProductShot";
import SectionHeading from "@/components/SectionHeading";
import TextLink from "@/components/TextLink";
import type { Faq } from "@/lib/faq";
import { neededOnFinal, parsePercent, percent } from "@/lib/grades";
import { SITE_URL } from "@/lib/site";
import { breadcrumbs, faqPage } from "@/lib/structuredData";
import { cn } from "@/lib/utils";

const PATH = "/final-grade-calculator";

const CALCULATOR_FAQS: Faq[] = [
  {
    question: "How do I work out what I need on my final?",
    answer:
      "Take the grade you want, subtract what you already have times the share of the course that isn't the final, and divide by the final's share. With 78% going in, a final worth 40% and 80% wanted: (80 - 78 x 0.6) / 0.4 = 83%.",
  },
  {
    question: "What is my current grade?",
    answer:
      "Your average on everything marked so far, weighted by how much each item is worth. Your school's portal often shows it; if it doesn't, Asetta works it out from your marks and the weights in your course outline.",
  },
  {
    question: "What if the answer is over 100%?",
    answer:
      "Then the grade you want can't be reached on the final alone, even with full marks. Try a lower target to see what is still possible, or check whether any other work is left to mark.",
  },
];

/** The answer, with its meaning in words and color: within reach, secured, or out of reach. */
function Result({ needed, target }: { needed: number | null; target: number }) {
  if (needed === null) {
    return (
      <p className="text-lg text-muted">
        Enter your current grade, the final&apos;s weight, and the grade you want.
      </p>
    );
  }
  if (needed <= 0) {
    return (
      <>
        <p className="text-[clamp(2.25rem,1.8rem+2vw,3.25rem)] leading-none font-semibold tracking-[-0.03em] text-success-text tabular-nums">
          0%
        </p>
        <p className="mt-3 text-lg text-ink">
          You&apos;ll finish with at least {percent(target)}% whatever you get on the final.
        </p>
      </>
    );
  }
  return (
    <>
      <p
        className={cn(
          "text-[clamp(2.25rem,1.8rem+2vw,3.25rem)] leading-none font-semibold tracking-[-0.03em] tabular-nums",
          needed > 100 ? "text-destructive-text" : "text-ink",
        )}
      >
        {percent(needed)}%
      </p>
      <p className="mt-3 text-lg text-ink">
        {needed > 100
          ? `More than full marks: ${percent(target)}% is out of reach on the final alone.`
          : `is what you need on the final to finish with ${percent(target)}%.`}
      </p>
    </>
  );
}

function Calculator() {
  const [current, setCurrent] = useState("78");
  const [weight, setWeight] = useState("40");
  const [target, setTarget] = useState("80");
  const ids = { current: useId(), weight: useId(), target: useId() };

  const currentValue = parsePercent(current);
  const weightValue = parsePercent(weight);
  const targetValue = parsePercent(target);
  const needed =
    currentValue === null || weightValue === null || targetValue === null
      ? null
      : neededOnFinal(currentValue, weightValue, targetValue);

  const fields = [
    {
      id: ids.current,
      label: "Current grade",
      hint: "Your average so far",
      value: current,
      set: setCurrent,
    },
    {
      id: ids.weight,
      label: "Final exam weight",
      hint: "Its share of the course",
      value: weight,
      set: setWeight,
    },
    {
      id: ids.target,
      label: "Grade you want",
      hint: "For the whole course",
      value: target,
      set: setTarget,
    },
  ];

  return (
    <div className="grid overflow-hidden rounded-panel bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-6 p-6 sm:p-10">
        {fields.map((field) => (
          <div key={field.id} className="flex items-center justify-between gap-4">
            <div>
              <label htmlFor={field.id} className="block font-semibold text-ink">
                {field.label}
              </label>
              <p className="text-[15px] text-muted">{field.hint}</p>
            </div>
            <PercentField id={field.id} value={field.value} onChange={field.set} />
          </div>
        ))}
      </div>
      <div
        className="flex flex-col justify-center bg-amber-tint p-6 sm:p-10"
        aria-live="polite"
        aria-atomic
      >
        <Result needed={needed} target={targetValue ?? 0} />
      </div>
    </div>
  );
}

export default function FinalGradeCalculatorPage() {
  return (
    <Layout
      title="Final grade calculator: what do I need on my final? | Asetta"
      description="Work out the mark you need on your final exam to finish a course with the grade you want. Free, no sign-up: enter your current grade, the final's weight and your target."
      path={PATH}
      jsonLd={[
        breadcrumbs("Final grade calculator", PATH),
        {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Final grade calculator",
          url: `${SITE_URL}${PATH}`,
          applicationCategory: "EducationalApplication",
          operatingSystem: "Any (web browser)",
          offers: { "@type": "Offer", price: "0", priceCurrency: "CAD" },
        },
        faqPage(CALCULATOR_FAQS),
      ]}
    >
      <PageHero
        title="Final grade calculator"
        subtitle="Find the mark you need on your final exam to finish the course with the grade you want."
      />
      <Container className="pb-24 md:pb-32">
        <div className="mx-auto max-w-4xl">
          <Calculator />
        </div>
      </Container>

      <section aria-labelledby="how-title" className="pb-24 md:pb-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
            <SectionHeading
              id="how-title"
              title="How it's worked out."
              lead="What you have counts for its share of the course; the final makes up the rest."
            />
            <div className="space-y-6 text-[17px] leading-relaxed text-muted">
              <p className="rounded-card bg-surface px-6 py-5 text-lg text-ink tabular-nums">
                Needed = (wanted - current &times; (1 - final weight)) &divide; final weight
              </p>
              <p>
                Say you have <span className="font-semibold text-ink">78%</span> going into a final
                worth <span className="font-semibold text-ink">40%</span>, and you want{" "}
                <span className="font-semibold text-ink">80%</span>. The other 60% of the course is
                worth 78 &times; 0.6 = 46.8 points. To reach 80 you need 33.2 more from the final,
                and 33.2 &divide; 0.4 = <span className="font-semibold text-ink">83%</span>.
              </p>
              <p>
                This assumes your current grade covers everything except the final. If other work is
                still to be marked,{" "}
                <TextLink href="/features#grades">Asetta works it out per course</TextLink>, with
                every assessment counted.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="track-title" className="bg-surface py-24 md:py-32">
        <Container>
          <SectionHeading
            id="track-title"
            align="center"
            title="Never do this math by hand again."
            lead="Asetta keeps every course's grade as marks come in, and what you need on all that's left."
          />
        </Container>
        <Container className="mt-14 md:mt-20">
          <ProductShot
            shot="course"
            alt="A course page in Asetta: the current grade, the average needed on what's left, and each assessment with its weight and mark."
            sizes="(min-width: 1280px) 1200px, calc(100vw - 48px)"
          />
        </Container>
      </section>

      <section aria-labelledby="calc-faq-title" className="py-24 md:py-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
            <SectionHeading id="calc-faq-title" title="About the calculator." />
            <FaqList faqs={CALCULATOR_FAQS} />
          </div>
        </Container>
      </section>

      <CTAPanel
        title="Know what you need in every course."
        trackLabel="Try Asetta - Calculator CTA"
      />
    </Layout>
  );
}
