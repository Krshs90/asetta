import Container from "./Container";

interface PageHeroProps {
  title: React.ReactNode;
  subtitle: React.ReactNode;
  children?: React.ReactNode;
}

/** The top of an inner page: its one title and, in a line, what the page is for. */
export default function PageHero({ title, subtitle, children }: PageHeroProps) {
  return (
    <Container className="pt-16 pb-16 text-center md:pt-28 md:pb-20">
      <h1 className="mx-auto max-w-3xl text-[clamp(2.5rem,1.6rem+3.4vw,4.25rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-ink">
        {title}
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-balance text-muted md:text-xl">
        {subtitle}
      </p>
      {children}
    </Container>
  );
}
