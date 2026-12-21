import Container from "@/components/Container";
import CTAPanel from "@/components/CTAPanel";
import Layout from "@/components/Layout";
import PageHero from "@/components/PageHero";
import TextLink from "@/components/TextLink";
import { SOURCE_URL } from "@/lib/site";
import { breadcrumbs } from "@/lib/structuredData";

export default function AboutPage() {
  return (
    <Layout
      title="About | Asetta"
      description="Why Asetta exists: a free planner built by a student for students making the move to post-secondary independence."
      path="/about"
      jsonLd={[breadcrumbs("About", "/about")]}
    >
      <PageHero
        title="Built by a student who needed it."
        subtitle="Asetta started as one student's way through a hard first year."
      />

      <Container className="pb-24 md:pb-32">
        <div className="mx-auto max-w-4xl">
          <section className="rounded-panel bg-surface p-6 sm:p-8 md:p-14">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              A note from our founder
            </h2>
            <blockquote className="mt-8 max-w-3xl text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-snug font-medium tracking-[-0.015em] text-balance text-ink">
              "I was completely overwhelmed in my first year. Going from structured high school to
              managing complex course loads and deadlines felt impossible."
            </blockquote>
            <div className="mt-8 max-w-2xl space-y-5 text-lg leading-relaxed text-pretty text-muted">
              <p>
                Despite being successful in high school, I was constantly stressed about missing
                assignments and deadlines. I wasn't alone. Most of my friends were struggling with
                the same transition from structured support to complete academic independence. As a
                software engineering student, I realized technology could bridge that gap. So I
                built Asetta, not as a business opportunity, but as the solution I desperately
                needed.
              </p>
              <p>
                I remembered that feeling of stress and knew financial barriers shouldn't prevent
                students from getting help.{" "}
                <strong className="font-semibold text-ink">
                  That's why Asetta will always remain completely free for students.
                </strong>
              </p>
              <p>
                I'm now in my fourth year and still use Asetta daily to manage my course load and
                deadlines. Every feature comes from something I've needed or heard other students
                ask for. If my first-year struggles can help even one student feel more in control
                of their studies, every hour building this was worth it.
              </p>
            </div>
            <footer className="mt-10 flex items-center gap-4">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-tint text-lg font-semibold text-amber-text"
                aria-hidden
              >
                E
              </span>
              <span>
                <span className="block font-semibold text-ink">Eleazar</span>
                <span className="block text-[15px] text-muted">
                  Founder and student, 4th year Software Engineering, University of Guelph
                </span>
              </span>
            </footer>
          </section>
          <p className="mt-10 text-center text-lg text-muted">
            Asetta is open source. <TextLink href={SOURCE_URL}>See the code on GitHub</TextLink>.
          </p>
        </div>
      </Container>

      <CTAPanel
        title="Free for students, and it stays that way."
        trackLabel="Try Asetta - About CTA"
      />
    </Layout>
  );
}
