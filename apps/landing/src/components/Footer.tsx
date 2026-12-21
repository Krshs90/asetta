import Link from "next/link";
import { FOOTER_LINK_GROUPS, LINKEDIN_URL, TAGLINE } from "@/lib/site";
import Container from "./Container";
import Logo from "./Logo";
import { LinkedInIcon } from "./icons";

/** The brand and the tagline on the left, three groups of links on the right, then one line. */
export default function Footer() {
  return (
    <footer className="bg-surface">
      <Container className="pt-16 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] md:pt-20">
        <div className="flex flex-col gap-12 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Logo href="/" />
            <p className="mt-4 text-[15px] leading-relaxed text-muted">{TAGLINE}</p>
          </div>

          <div className="grid grid-cols-2 gap-x-16 gap-y-10 sm:grid-cols-3">
            {FOOTER_LINK_GROUPS.map((group) => (
              <nav key={group.heading} aria-label={group.heading}>
                <h2 className="text-[15px] font-semibold text-ink">{group.heading}</h2>
                <ul className="mt-4 space-y-3">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-[15px] text-muted transition-colors duration-150 hover:text-ink"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex items-center justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
          <p>&copy; {new Date().getFullYear()} Asetta, Ontario, Canada</p>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Asetta on LinkedIn"
            className="-mr-2.5 inline-flex size-11 items-center justify-center rounded-control transition-colors duration-150 hover:bg-fill hover:text-ink"
          >
            <LinkedInIcon />
          </a>
        </div>
      </Container>
    </footer>
  );
}
