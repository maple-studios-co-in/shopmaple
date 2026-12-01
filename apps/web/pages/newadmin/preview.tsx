import type { GetServerSideProps } from "next";
import Head from "next/head";
import { SitePreviewApp } from "@/NewAdmin/components/app";
import { markPrivate, requestedPageId } from "@/NewAdmin/lib/route";

type Props = { pageId: string | null };

/** /newadmin/preview: the store saved in this browser, full screen and clickable; ?page= opens one of its pages. */
export const getServerSideProps: GetServerSideProps<Props> = async ({ res, query }) => {
  markPrivate(res);
  return { props: { pageId: requestedPageId(query.page) } };
};

export default function NewAdminPreviewPage({ pageId }: Props) {
  return (
    <>
      <Head>
        <title>Store preview · Maple Studio</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <SitePreviewApp pageId={pageId ?? undefined} />
    </>
  );
}
