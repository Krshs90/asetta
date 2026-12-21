import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_LINKS, REGISTER_URL } from "@/lib/site";
import { useScrollLock } from "@/hooks/useScrollLock";
import { pauseSmoothScroll } from "@/lib/smoothScroll";
import Logo from "./Logo";
import ButtonLink from "./Button";
import { CloseIcon, MenuIcon } from "./icons";

const linkClasses = (active: boolean) =>
  cn(
    "rounded-control px-3 py-2 text-[15px] font-medium transition-colors duration-150",
    active ? "text-ink" : "text-muted hover:bg-fill hover:text-ink",
  );

/**
 * The fixed bar: the logo and the pages on the left, one "Try Asetta" on the right (Log in is in
 * the footer, and on the sign-up page it leads to). It is white and gains a soft shadow, not a
 * border, once the page scrolls. Below `md` the pages move into a sheet under the bar and the
 * button stays in it.
 */
export default function Header() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useScrollLock(menuOpen);
  useEffect(() => pauseSmoothScroll(menuOpen), [menuOpen]);

  const isActive = (href: string) => router.pathname.startsWith(href);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleEscape);
    router.events.on("routeChangeStart", close);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      router.events.off("routeChangeStart", close);
    };
  }, [menuOpen, router.events]);

  return (
    <header
      className={cn(
        "pt-safe-only fixed top-0 right-[var(--scroll-lock-strip,0px)] left-0 z-50 bg-page transition-shadow duration-200",
        (scrolled || menuOpen) && "shadow-[0_1px_12px_rgb(26_26_26/0.07)]",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6 lg:px-10">
        <Logo href="/" />

        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={linkClasses(isActive(link.href))}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <ButtonLink href={REGISTER_URL} trackLabel="Try Asetta - Header" className="ml-auto">
          Try Asetta
        </ButtonLink>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="-mr-2 -ml-3 flex size-11 items-center justify-center rounded-control text-ink transition-colors duration-150 hover:bg-fill md:hidden"
        >
          {menuOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="fixed inset-x-0 top-[calc(4rem+env(safe-area-inset-top,0px))] bottom-0 overflow-y-auto bg-page px-6 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] motion-safe:animate-fade-in md:hidden"
        >
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className="flex min-h-14 items-center text-2xl font-semibold tracking-tight text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
