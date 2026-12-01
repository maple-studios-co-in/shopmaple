/**
 * The new admin's two addresses (pages/newadmin): /newadmin, the builder, and /newadmin/preview, the saved store full
 * screen. They are staff pages, so a browser or the CDN never stores them and search engines never index them, as for
 * /admin. The old admin gets those headers from next.config.ts and proxy.ts, which the new admin leaves untouched, so
 * its pages set them themselves. The preview opens the page that ?page= names.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { GetServerSidePropsContext } from "next";
import { installUiDom } from "./support/ui-dom";

// The pages load the builder's components, and Radix and React DOM check once, as they load, whether there is a DOM.
// Load them as a browser would, so the tests that render later in the same run (test/newadmin.test.tsx) still find one.
installUiDom("http://localhost:3000/newadmin");
const builder = await import("@/pages/newadmin/index");
const preview = await import("@/pages/newadmin/preview");

function visit(query: Record<string, string | string[]> = {}) {
  const headers = new Map<string, string>();
  const res = { setHeader(name: string, value: string | number | readonly string[]) { headers.set(name.toLowerCase(), String(value)); return res; } };
  const context = { query, res, req: { headers: {} }, resolvedUrl: "/newadmin" } as unknown as GetServerSidePropsContext;
  return { context, headers };
}

for (const [address, page] of [["/newadmin", builder], ["/newadmin/preview", preview]] as const) {
  test(`${address} is never stored or indexed`, async () => {
    const { context, headers } = visit();
    await page.getServerSideProps(context);
    assert.equal(headers.get("cache-control"), "private, no-store");
    assert.equal(headers.get("x-robots-tag"), "noindex, nofollow");
  });
}

test("the preview receives the page ?page= names, and no page when the address names none, several or a malformed one", async () => {
  const props = async (query: Record<string, string | string[]>) => {
    const result = await preview.getServerSideProps(visit(query).context);
    return "props" in result ? await result.props : undefined;
  };
  assert.deepEqual(await props({ page: "p-about" }), { pageId: "p-about" });
  assert.deepEqual(await props({}), { pageId: null });
  assert.deepEqual(await props({ page: "" }), { pageId: null });
  assert.deepEqual(await props({ page: ["p-about", "p-faq"] }), { pageId: null });
  assert.deepEqual(await props({ page: "<script>" }), { pageId: null });
  assert.deepEqual(await props({ page: "p-".padEnd(65, "x") }), { pageId: null });
});
