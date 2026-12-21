import ButtonLink from "@/components/Button";
import Container from "@/components/Container";
import Layout from "@/components/Layout";

export default function NotFoundPage() {
  return (
    <Layout
      title="Page not found | Asetta"
      description="This page doesn't exist. Head back to the Asetta home page."
      path="/404"
      noindex
    >
      <Container className="pt-24 pb-32 text-center md:pt-32 md:pb-40">
        <p className="text-lg font-medium text-muted">404</p>
        <h1 className="mx-auto mt-3 max-w-2xl text-[clamp(2.5rem,1.7rem+3vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink">
          This page isn&apos;t on the syllabus.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted">
          The link may be old, or the address may have a typo.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <ButtonLink href="/" size="lg">
            Go to the home page
          </ButtonLink>
          <ButtonLink href="/faq" variant="ghost" size="lg" withArrow>
            Read the FAQ
          </ButtonLink>
        </div>
      </Container>
    </Layout>
  );
}
