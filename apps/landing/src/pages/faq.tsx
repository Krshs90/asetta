import Container from "@/components/Container";
import CTAPanel from "@/components/CTAPanel";
import FaqList from "@/components/FaqList";
import Layout from "@/components/Layout";
import PageHero from "@/components/PageHero";
import TextLink from "@/components/TextLink";
import { ALL_FAQS, FAQ_GROUPS } from "@/lib/faq";
import { breadcrumbs, faqPage } from "@/lib/structuredData";

export default function FaqPage() {
  return (
    <Layout
      title="FAQ | Asetta"
      description="Answers about Asetta: what it costs, how the course outline upload works, how grades are worked out, reminders, calendar export, and your data."
      path="/faq"
      jsonLd={[breadcrumbs("FAQ", "/faq"), faqPage(ALL_FAQS)]}
    >
      <PageHero
        title="Frequently asked questions"
        subtitle={
          <>
            What students ask before they sign up. Something not here?{" "}
            <TextLink href="/contact">Ask us</TextLink>.
          </>
        }
      />
      <Container className="pb-24 md:pb-32">
        <div className="space-y-16 md:space-y-20">
          {FAQ_GROUPS.map((group) => (
            <section
              key={group.heading}
              aria-label={group.heading}
              className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16"
            >
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-ink lg:pt-4">
                {group.heading}
              </h2>
              <FaqList faqs={group.faqs} />
            </section>
          ))}
        </div>
      </Container>
      <CTAPanel title="Ready when your outlines are." trackLabel="Try Asetta - FAQ CTA" />
    </Layout>
  );
}
