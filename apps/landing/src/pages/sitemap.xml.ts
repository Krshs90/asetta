import type { GetServerSideProps } from "next";
import { SITE_URL, SITEMAP_PATHS } from "@/lib/site";

/** The sitemap search engines read: every indexable page, built from `SITEMAP_PATHS`. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const urls = SITEMAP_PATHS.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join("\n");
  res.setHeader("Content-Type", "application/xml");
  // The page list changes only with a deploy, so the CDN can hold it for a day
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=86400");
  res.write(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
  res.end();
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
