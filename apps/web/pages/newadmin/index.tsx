import type { GetServerSideProps } from "next";
import Head from "next/head";
import { SiteBuilderApp } from "@/NewAdmin/components/app";
import { markPrivate } from "@/NewAdmin/lib/route";

/** /newadmin: the new admin, Maple Studio (NewAdmin/README.md). Rendered per request and never stored, as /admin. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  markPrivate(res);
  return { props: {} };
};

export default function NewAdminPage() {
  return (
    <>
      <Head>
        <title>Maple Studio</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <SiteBuilderApp />
    </>
  );
}
