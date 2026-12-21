import { useEffect } from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Manrope } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { startSmoothScroll } from "@/lib/smoothScroll";
import "lenis/dist/lenis.css";
import "@/styles/globals.css";

// The platform's face, served from this site by next/font
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

// Page views (including client-side route changes) are tracked automatically
// by GA4 Enhanced Measurement; do not add manual page-view tracking here.
export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => startSmoothScroll(), []);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ffffff" />
        <link rel="icon" href="/images/favicon.ico" />
        <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/images/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/images/apple-touch-icon.png" />
        <link
          rel="icon"
          type="image/png"
          sizes="192x192"
          href="/images/android-chrome-192x192.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="512x512"
          href="/images/android-chrome-512x512.png"
        />
      </Head>
      <div className={`${manrope.variable} font-sans`}>
        <Component {...pageProps} />
      </div>
      {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
      )}
    </>
  );
}
