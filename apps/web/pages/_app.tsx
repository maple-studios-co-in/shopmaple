import type { AppProps } from "next/app";
import Head from "next/head";
// The new admin's fonts: Geist for its own screens, and Maple's DM Sans and Red Hat Display for the store it draws.
import "@fontsource-variable/geist";
import "@fontsource-variable/dm-sans/opsz.css";
import "@fontsource-variable/dm-sans/opsz-italic.css";
import "@fontsource/red-hat-display/400.css";
import "@fontsource/red-hat-display/400-italic.css";
import "@fontsource/red-hat-display/500.css";
import "@fontsource/red-hat-display/600.css";
import "@fontsource/red-hat-display/700.css";
import "@/NewAdmin/styles/new-admin.css";

/**
 * The app shell of Next.js's pages router, which holds only the new admin (NewAdmin/README.md). The store and the old
 * admin live in app/ under app/layout.tsx: a page here gets none of that layout, its styles or its data, and nothing
 * here loads on their pages.
 */
const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='7' fill='%23741a14'/><text x='16' y='22.5' font-family='Arial,sans-serif' font-size='17' font-weight='700' fill='white' text-anchor='middle'>M</text></svg>";

export default function NewAdminShell({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" key="viewport" />
        <link rel="icon" href={icon} key="icon" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
