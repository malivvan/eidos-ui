#!/usr/bin/env node
// Build the release artifact: one zip the host can serve as-is.
//
// `npm run bundle` runs the production build first (`npm run build`, which ends
// with the self-containment check), then this script:
//
//   - writes dist/manifest.json — the artifact describing itself (name,
//     version, commit, build time, the eight entries and where a host mounts
//     them), so a release zip carries its own provenance;
//   - packs the *contents* of dist/ at the archive root (index.html,
//     cortex.html, memory.html, ontology.html, people.html, settings.html,
//     tools.html, metrics.html, assets/, manifest.json), which is the shape an `//go:embed` + `archive/zip` host
//     expects — no wrapper directory to strip;
//   - writes the same archive's sha256 beside it;
//   - prints what it produced.
//
// The zip is the default release output of eidos-ui: the GitHub release
// workflow uploads `release/eidos-ui_v<version>.zip` and its `.sha256`.
//
// Requires the Info-ZIP `zip` binary (present on GitHub's ubuntu runners and on
// most development machines). It is deliberately not an npm dependency: the
// release must not be shaped by a JavaScript reimplementation of the format.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const release = resolve(root, "release");

const fail = (message) => {
  console.error(`bundle: ${message}`);
  process.exit(1);
};

const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const version = pkg.version;
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  fail(`package.json version ${JSON.stringify(version)} is not MAJOR.MINOR.PATCH`);
}

const entries = ["index.html", "cortex.html", "memory.html", "ontology.html", "people.html", "settings.html", "tools.html", "metrics.html"];
const mounts = {
  chat: "/",
  cortex: "/cortex/",
  memory: "/memory/",
  ontology: "/ontology/",
  people: "/people/",
  settings: "/settings/",
  tools: "/tools/",
  metrics: "/metrics/",
};

for (const entry of entries) {
  try {
    if (!statSync(join(dist, entry)).isFile()) throw new Error("not a file");
  } catch {
    fail(`${relative(root, join(dist, entry))} is missing — run the build first`);
  }
}

/** Every file under dist/, as `/`-separated paths relative to dist, sorted. */
function walk(dir, prefix = "") {
  const files = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(path).isDirectory()) files.push(...walk(path, rel));
    else files.push(rel.split(sep).join("/"));
  }
  return files;
}

function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "unknown";
  }
}

// The artifact describes itself. It is written before the walk so it is part of
// the archive, and it is the one place a host can learn which build it serves.
const manifest = {
  name: "eidos-ui",
  version,
  commit: commit(),
  builtAt: new Date().toISOString(),
  entries,
  mounts,
};
writeFileSync(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const files = walk(dist);
for (const entry of entries) {
  if (!files.includes(entry)) fail(`${entry} did not survive the build`);
}

rmSync(release, { recursive: true, force: true });
mkdirSync(release, { recursive: true });

const archive = join(release, `eidos-ui_v${version}.zip`);
try {
  // -X drops the extra attributes a platform may add, and a sorted file list
  // keeps the archive's order stable. Timestamps still come from the build, so
  // compare contents, not bytes, between two runs.
  execFileSync("zip", ["-q", "-X", archive, ...files], {
    cwd: dist,
    stdio: "inherit",
  });
} catch (error) {
  if (error.code === "ENOENT") {
    fail("the `zip` command is not installed (apt install zip / brew install zip)");
  }
  fail(`zip failed: ${error.message}`);
}

const bytes = readFileSync(archive);
const digest = createHash("sha256").update(bytes).digest("hex");
const checksum = `${archive}.sha256`;
writeFileSync(checksum, `${digest}  ${archive.split(sep).pop()}\n`);

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
console.log(
  `bundle: ${relative(root, archive)} — ${files.length} files, ${kb(bytes.length)}, sha256 ${digest}`,
);
console.log(`bundle: ${relative(root, checksum)}`);
