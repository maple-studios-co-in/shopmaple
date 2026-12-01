/**
 * Runs the new admin's own tests (NewAdmin/test) with the web app's test command, so `npm test` and CI check them with
 * the rest. The new admin keeps everything, its tests included, in its own folder (NewAdmin/README.md).
 */
import { readdirSync } from "node:fs";

const folder = new URL("../NewAdmin/test/", import.meta.url);
for (const name of readdirSync(folder).filter((file) => /\.test\.tsx?$/.test(file)).sort()) {
  await import(new URL(name, folder).href);
}
