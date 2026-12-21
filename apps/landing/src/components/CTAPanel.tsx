import { REGISTER_URL } from "@/lib/site";
import ButtonLink from "./Button";
import Container from "./Container";

interface CTAPanelProps {
  title: string;
  trackLabel: string;
}

/**
 * Every page's close: one amber-tinted panel, the platform's sidebar tone, with the page's last
 * line and "Try Asetta". Place it directly under the page's content.
 */
export default function CTAPanel({ title, trackLabel }: CTAPanelProps) {
  return (
    <section aria-labelledby="cta-title" className="pb-24 md:pb-32">
      <Container>
        <div className="rounded-panel bg-amber-tint px-6 py-16 text-center md:px-12 md:py-24">
          <h2
            id="cta-title"
            className="mx-auto max-w-2xl text-[clamp(2rem,1.45rem+2.1vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-balance text-ink"
          >
            {title}
          </h2>
          <ButtonLink
            href={REGISTER_URL}
            size="lg"
            withArrow
            trackLabel={trackLabel}
            className="mt-9"
          >
            Try Asetta
          </ButtonLink>
          <p className="mt-4 text-[15px] text-muted">Free for students.</p>
        </div>
      </Container>
    </section>
  );
}
