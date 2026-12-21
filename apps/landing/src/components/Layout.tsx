import Head from "next/head";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";
import Header from "./Header";
import Footer from "./Footer";

/** Structured data for search engines; each page adds what describes it. */
export type JsonLd = Record<string, unknown>;

interface LayoutProps {
  title: string;
  description: string;
  /** The page's path ("/faq"), for its canonical URL and link previews. */
  path: string;
  /** Kept out of search results (the 404). */
  noindex?: boolean;
  jsonLd?: JsonLd[];
  children: React.ReactNode;
}

/**
 * Page shell shared by every route: the document head (title, description, canonical URL, link
 * previews, structured data), the fixed header, the footer, and a main area padded below the
 * header (notch-safe via .pt-page).
 */
export default function Layout({
  title,
  description,
  path,
  noindex = false,
  jsonLd = [],
  children,
}: LayoutProps) {
  const url = `${SITE_URL}${path}`;
  const image = `${SITE_URL}${OG_IMAGE}`;

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        {noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="en_CA" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image} />
        {jsonLd.map((data, index) => (
          <script
            key={index}
            type="application/ld+json"
            // JSON.stringify output is safe to inline once "<" is escaped, so no string in the
            // data can close the script tag
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
          />
        ))}
      </Head>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="pt-page relative grow">
        {children}
      </main>
      <Footer />
    </div>
  );
}
