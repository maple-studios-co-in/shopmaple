/**
 * The new admin stands on its own (owner, 30 Nov 2026). NewAdmin imports nothing from the rest of the web app, neither
 * the store nor the old admin at /admin, and nothing there imports NewAdmin. Only the route entries in pages/ and the
 * test entry that runs these tests reach into it. Either side can then change, or the old admin be retired, without
 * breaking the other.
 *
 * Every path inside the app must also match the file's real letter case: Windows forgives "@/newadmin/...", the
 * Linux server that builds a release does not.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const web = fileURLToPath(new URL("../../", import.meta.url));
const newAdmin = path.join(web, "NewAdmin");
const manifest = JSON.parse(readFileSync(path.join(web, "package.json"), "utf8")) as Record<string, Record<string, string> | undefined>;
const packages = new Set([...Object.keys(manifest.dependencies ?? {}), ...Object.keys(manifest.devDependencies ?? {})]);
/** Files outside NewAdmin that may load it: the routes (pages/) and the test entry. */
const entries = (file: string) => file.startsWith(`pages${path.sep}`) || file === path.join("test", "newadmin.test.tsx");
/** NewAdmin's own route entries, which its tests load: Next.js only finds pages in pages/ (README.md). */
const routeEntry = (full: string) => full.startsWith(path.join(web, "pages") + path.sep);

const sourceExtensions = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"];
function sourceFiles(dir: string, skip: (relative: string) => boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    const relative = path.relative(web, full);
    if (skip(relative)) return [];
    if (entry.isDirectory()) return sourceFiles(full, skip);
    return sourceExtensions.includes(path.extname(entry.name)) ? [full] : [];
  });
}

/** What a file loads: import/export ... from, import(), require(), CSS @import and Tailwind @source. */
function specifiers(file: string) {
  const text = readFileSync(file, "utf8");
  const patterns = file.endsWith(".css")
    ? [/@(?:import|source)\s+["']([^"']+)["']/g]
    : [/^\s*(?:import|export)\s[^;]*?\sfrom\s+["']([^"']+)["']/gm, /^\s*import\s+["']([^"']+)["']/gm, /\b(?:import|require)\(\s*["']([^"']+)["']\s*\)/g];
  return patterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => match[1]!));
}

/** Whether a path exists with exactly this letter case, segment by segment from the web app's folder. */
function existsExactly(target: string) {
  const parts = path.relative(web, target).split(path.sep).filter(Boolean);
  let dir = web;
  for (const part of parts) {
    if (part === "..") return false;
    let names: string[];
    try { names = readdirSync(dir); } catch { return false; }
    if (!names.includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}
/** The file an import inside the app names, tried the way the bundler does, or null when none exists in that case. */
function resolveInside(base: string) {
  const candidates = [base, ...sourceExtensions.map((ext) => base + ext), path.join(base, "index.ts"), path.join(base, "index.tsx")];
  return candidates.find((candidate) => existsExactly(candidate) && statSync(candidate).isFile()) ?? null;
}
function target(file: string, specifier: string) {
  if (specifier.startsWith("@/")) return path.join(web, specifier.slice(2));
  if (specifier.startsWith(".")) return path.resolve(path.dirname(file), specifier);
  return null;
}
const packageName = (specifier: string) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
const insideNewAdmin = (full: string) => full === newAdmin || full.startsWith(newAdmin + path.sep);

test("NewAdmin loads only its own files, Node's built-ins and the web app's declared packages", () => {
  const problems = sourceFiles(newAdmin, () => false).flatMap((file) => specifiers(file).flatMap((specifier) => {
    const where = `${path.relative(web, file)} -> ${specifier}`;
    if (specifier.startsWith("node:") || builtinModules.includes(specifier)) return [];
    const full = target(file, specifier);
    if (!full) return packages.has(packageName(specifier)) ? [] : [`${where} (not a dependency of apps/web)`];
    const testOfRoute = file.startsWith(path.join(newAdmin, "test") + path.sep) && routeEntry(full);
    if (!insideNewAdmin(full) && !testOfRoute) return [`${where} (outside NewAdmin)`];
    // A Tailwind @source names a folder.
    if (file.endsWith(".css") && existsExactly(full) && statSync(full).isDirectory()) return [];
    return resolveInside(full) ? [] : [`${where} (no such file, or a different letter case)`];
  }));
  assert.deepEqual(problems, []);
});

test("nothing outside NewAdmin loads it, except the route entries in pages/ and the test entry", () => {
  const skip = (relative: string) => /^(NewAdmin|node_modules|\.next|public)$/.test(relative) || relative.startsWith(`.next${path.sep}`);
  const problems = sourceFiles(web, skip).flatMap((file) => {
    const relative = path.relative(web, file);
    return specifiers(file).flatMap((specifier) => {
      const full = target(file, specifier);
      if (!full || !insideNewAdmin(full)) return [];
      if (!entries(relative)) return [`${relative} -> ${specifier} (only pages/ and the test entry may load NewAdmin)`];
      return resolveInside(full) ? [] : [`${relative} -> ${specifier} (no such file, or a different letter case)`];
    });
  });
  assert.deepEqual(problems, []);
});
