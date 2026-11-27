#!/usr/bin/env node
// The build's last step: prove that the bundle is self-contained.
//
// The pages are embedded in the binary and served from a mux that may sit under
// any prefix, so an asset that is fetched from a CDN (a web font, an icon, a
// stylesheet) would be a page that renders differently offline, slower, and
// from someone else's server. Vite copies what an entry references into dist/;
// this checks the result rather than trusting it:
//
//   - every local URL in the built HTML and CSS resolves to a file in dist/,
//   - nothing in them points at the network,
//   - the font the theme asks for is actually there, in both families.
//
// Run by `npm run build` after `vite build`; exits non-zero with every problem
// it found, so a broken asset fails the build instead of the page.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const dist = resolve(process.cwd(), "dist");
const problems = [];
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) walk(path);
    else files.push(path);
  }
}

try {
  walk(dist);
} catch {
  console.error(`check-assets: no ${relative(process.cwd(), dist)}/ — run vite build first`);
  process.exit(1);
}

const isExternal = (url) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url) || /^https?:/i.test(url);
const isInline = (url) => /^(?:data:|blob:|#|mailto:|tel:|javascript:)/i.test(url);

/** Resolve a URL found in `from` to a file, or record why it cannot be. */
function check(url, from, context) {
  const clean = url.trim().replace(/^['"]|['"]$/g, "").split(/[?#]/, 1)[0];
  if (!clean || isInline(url)) return;
  // A mount point, not a file: the live view's <base href="/"> names the prefix
  // the host serves it under, and that prefix is a directory.
  if (clean === "/" || clean === "./" || clean === "." || clean.endsWith("/")) return;
  if (isExternal(url) || clean.startsWith("//")) {
    problems.push(`${relative(dist, from)}: ${context} points at the network: ${url}`);
    return;
  }
  const path = clean.startsWith("/") ? join(dist, clean) : resolve(dirname(from), clean);
  try {
    if (!statSync(path).isFile()) throw new Error("not a file");
  } catch {
    problems.push(`${relative(dist, from)}: ${context} names a file that is not in dist/: ${url}`);
  }
}

const htmlFiles = files.filter((f) => f.endsWith(".html"));
const cssFiles = files.filter((f) => f.endsWith(".css"));

for (const file of htmlFiles) {
  // <base href> is the host's mount point (see above), not an asset the build
  // resolves, so it is not scanned with the references.
  const html = readFileSync(file, "utf8").replace(/<base\b[^>]*>/gi, "");
  for (const [, url] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) check(url, file, "html reference");
}

let fontFaces = 0;
for (const file of cssFiles) {
  const css = readFileSync(file, "utf8");
  fontFaces += (css.match(/@font-face\s*\{/g) ?? []).length;
  for (const [, url] of css.matchAll(/url\(\s*([^)]+?)\s*\)/g)) check(url, file, "css url()");
}

if (htmlFiles.length === 0) problems.push("dist/ has no HTML entry: the build emitted nothing to serve");
if (cssFiles.length === 0) problems.push("dist/ has no stylesheet");

// The theme sets text in Geist; if the faces are missing the browser falls back
// to whatever the system has, which is a different page than the one designed.
const fonts = files.filter((f) => f.endsWith(".woff2"));
if (fonts.length === 0) problems.push("dist/ has no .woff2: the bundled Geist face is missing");
if (fontFaces === 0) problems.push("no @font-face in the built CSS: nothing would load Geist");
const faces = cssFiles.map((f) => readFileSync(f, "utf8")).join("\n");
for (const family of ["Geist Variable", "Geist Mono Variable"]) {
  if (!faces.includes(family)) problems.push(`the built CSS never declares ${family}`);
}

if (problems.length > 0) {
  console.error(`check-assets: ${problems.length} problem(s)\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const total = files.reduce((n, f) => n + statSync(f).size, 0);
console.log(
  `check-assets: ${files.length} files (${kb(total)}), ${fonts.length} font files, ` +
    `${fontFaces} @font-face rules, no external references`,
);
