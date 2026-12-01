/**
 * What the new admin's route entries (pages/newadmin) do on the server. They are staff pages: never stored by a
 * browser or the CDN and never indexed, the same as /admin. The old admin gets those headers from next.config.ts and
 * proxy.ts, which the new admin leaves untouched, so its pages set them here.
 */
type Response = { setHeader(name: string, value: string): unknown };

export function markPrivate(res: Response) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}

/** The page id ?page= names (the builder makes ids like "p-1a2b3c4d5"), or null when there is none, several or a malformed one. */
export function requestedPageId(value: string | string[] | undefined): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
}
