import { Html, Head, Main, NextScript } from "next/document";
import { ACCENT_SCRIPT } from "../utils/theme";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: ACCENT_SCRIPT }} />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
