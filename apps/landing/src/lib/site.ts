// Single source of truth for site-wide URLs, navigation, and metadata.

/** The marketing site's own address: canonical URLs, the sitemap and structured data use it. */
export const SITE_URL = "https://www.asetta.me";
export const APP_URL = "https://asetta.me";
export const REGISTER_URL = `${APP_URL}/register`;
export const LOGIN_URL = `${APP_URL}/login`;

export const SITE_NAME = "Asetta";
/** The brand line: the home hero, the footer and the default title. The only slogan. */
export const TAGLINE = "Know what's due. Know what you need.";

// Default document title and meta description (_app fallback and home page).
export const SITE_TITLE = `Asetta | ${TAGLINE}`;
export const SITE_DESCRIPTION =
  "Asetta is a free planner for university and college students. Upload your course outlines and it tracks every deadline, weight and grade, and works out what you need on your final.";

/** The image link previews show (1200 x 630), in `public/`. */
export const OG_IMAGE = "/og.png";

export const CONTACT_EMAIL = "videna.psalmeleazar@gmail.com";
/** The public repo. The license asks a hosted version to link to its code, so the footer does. */
export const SOURCE_URL = "https://github.com/P541M/asetta";
export const LINKEDIN_URL = "https://www.linkedin.com/company/asetta/";

export interface NavLink {
  href: string;
  label: string;
}

// Header links. "Home" is intentionally absent; the logo links home.
export const NAV_LINKS: NavLink[] = [
  { href: "/features", label: "Features" },
  { href: "/final-grade-calculator", label: "Grade calculator" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
];

// Log in lives here, not in the header, which keeps one action: "Try Asetta"
export const FOOTER_LINK_GROUPS: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/final-grade-calculator", label: "Grade calculator" },
      { href: "/faq", label: "FAQ" },
      { href: LOGIN_URL, label: "Log in" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: SOURCE_URL, label: "Source code" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

/** Every indexable page, for the sitemap. */
export const SITEMAP_PATHS = [
  "/",
  "/features",
  "/final-grade-calculator",
  "/faq",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];
