# eidos-ui

The web interface of [eidos](https://github.com/malivvan/eidos): eight
single-page apps in one Vite + React + TypeScript + Tailwind 4 + shadcn/ui
project, built into one self-contained bundle and shipped as one release zip.

This repository is the frontend's own home (`github.com/malivvan/eidos-ui`),
on the `master` branch. It is a standalone project; the Go host has no copy of
this source: it embeds the release zip, in `internal/ui/eidos-ui.zip`.

## The eight pages

| Entry | App (`src/…`) | Mounted at | What it is |
|---|---|---|---|
| `index.html` | `chat` | `/` | the conversation with the companion: AG-UI streaming over `/agui`, the name from `/api/info`, the Markdown transcript export, image input when the model accepts it, the proactive-message badge, and the shared planner/executor activity strip with cache/token metrics |
| `cortex.html` | `cortex` | `/cortex/` | the cortex view: the brain drawn as a graph, with the live rail, explore/inspector panels, and Activity and Recalls opening as drawers; the graph defaults to linked nodes only and keeps unstored data untouched |
| `memory.html` | `memory` | `/memory/` | the memory page: the exposed review/pending queues, the classification review queue and its confidentiality operations, a full memory detail, compose and classify, the cortex ask search, and the memory/knowledge/conflict/state curation operations in one place |
| `people.html` | `people` | `/people/` | the people view: the roster of people the graph knows, their interpersonal trust edges, consent records, the sharing policy, the memories that mention them and a roster-level merge panel; a person's page is `?id=<node or profile key>` |
| `ontology.html` | `ontology` | `/ontology/` | the ontology page: the declared model and its versions, the derived draft with a plain-language guide and its review questions, plus the graph's instances grouped by type; the old entity view lives here and each instance links into the Cortex inspector |
| `tools.html` | `tools` | `/tools/` | the tools page: the agent's builtin tool catalog grouped by purpose, every configured MCP server with its running state, and Add / Remove / Edit / Discover / Restart / Test / Call / Log |
| `metrics.html` | `metrics` | `/metrics/` | the metrics page: the brain in numbers (Overview and Explore) plus the persisted runtime telemetry and correlated logs (Runtime and Logs) with request/trace filters |
| `settings.html` | `settings` | `/settings/` | the settings console: the host's operations in four sections (Identity, Models, Appearance, Destructive Actions), with the consolidated five-role Models setup (companion, planner, executor, listener, speaker) in its own section after Identity; interpersonal operations live in People and memory/classification operations live in Memory, and every operation that removes data is run from Destructive Actions |

The cortex view is one graph page; Activity and Recalls open as drawers over
it, and the old `/cortex/activity`, `/cortex/recalls`, `/cortex/analysis`,
`/cortex/ontology` and `/cortex/entity` routes redirect to the Graph drawer, the
Metrics page or the Ontology page. The memory page has Browse, Search, Write,
Curation and Classification; **Classification** (`?tab=classification`) reads
`confidentiality.review` and classifies one memory per card through
`confidentiality.classify`. The ontology page has Model, Instances and Versions,
with a plain-language guide above them; its Draft mode explains the proposal and
renders the review questions, details and derivation notes. The metrics page has
Overview, Runtime, Logs and Explore. The settings console has four sections —
**Identity · Models · Appearance · Destructive Actions** — and Destructive
Actions (`?tab=destructive`) is the one surface that is not a host group: it
collects every operation whose effect removes or irreversibly overwrites data,
each behind friction scaled to its blast radius — a plain yes-popup for a small
or rebuildable blast radius, a typed challenge for a large or blind one. The top bar names the framed pages in one order — Memory, Graph, People,
Ontology, Tools, Metrics, Settings — and links between them with paths relative
to each page's mount; the wordmark returns to the chat at the site root, and the
chat draws no bar itself. Below 1280px the top bar collapses into its menu.

## Moved operations

The console is a configuration surface. The operations that are inherently
interpersonal or memory-shaped live in their feature homes:

| Item | Old Settings location | New home |
|---|---|---|
| `rel.*` relationship and trust-edge operations | Relationships | People |
| `consent.list` / `consent.grant` / `consent.revoke` | Confidentiality | People consent panel |
| `confidentiality.review` / `confidentiality.classify` / `confidentiality.bulkDefault` | Confidentiality | Memory → Classification (`?tab=classification`) / Curation |
| `settings.save.sharing` (auto-accept) | Sharing | People sharing policy |
| `memory.*` (except its removals) | Memory | Memory → Browse / Write / Curation |
| `episode.*`, `knowledge.learn`, `opinion.opine`, `behavior.*` (except its removals) | Memory | Memory → Curation by intent |
| `conflict.*`, `embed.backfill` | Memory / Embeddings | Memory → Conflicts / Curate |
| `reflect.run`, `cache.reset`, `lifeboat.*` (except flush), `wm.*` (except clear), `action.log`, `proactive.*` (except discard) | Memory | Memory → Curation / State |
| `memory.delete`, `memory.curate`, `behavior.remove`, `behavior.remove-param`, `wm.clear`, `lifeboat.flush`, `proactive.discard_message` | Memory → Curation / memory detail | **Settings → Destructive Actions** |

Old Settings tabs for these groups render a short moved card that links to the
new page; surviving section, group and classification links still resolve
(`?tab=classification` lands on the Memory classification tab). The
Memory page's curation groups keep a card that points at Destructive Actions for
the removal controls that left them.

### Removed operations

Two operations are deliberately offered **nowhere** in the UI:

| Operation | What it does | Why it has no control |
|---|---|---|
| `memory.clear` | clears every memory | the blast radius is the whole memory store, which no page-level confirmation can scope |
| `memory.prune` | prunes memories by age or byte budget | the selection is blind until it has run, and the result cannot be reviewed before the delete |

They are not moved to Destructive Actions and not stubbed anywhere. The host
no longer declares either as a console operation (`memory.clear`'s underlying
`ClearMemories` remains for the recall bridge, while `memory.prune` was retired)
and the CLI has no per-store commands. The ids stay in `src/lib/destructive.ts`
(`REMOVED_OPERATION_IDS`) as a defensive guard and are pinned by tests.

## Destructive actions

One policy, stated once: a control that removes data exists in exactly one
place, and the friction it asks for is scaled to what it destroys.

- **Reads and ordinary writes stay on their feature home.** Observability reads
  run freely on the page cadences that already exist; classify, edit, accept,
  reject, remember and the conflict decisions are explicit-submit forms where
  they always were.
- **Every destructive write is in Settings → Destructive Actions.** Seven
  operations: delete one memory, curate-apply, remove a behavior, remove a
  behavior parameter, clear working memory, flush the lifeboat checkpoint, and
  discard a queued proactive message.
- **Two frictions.** A plain yes-popup when the blast radius is small or the
  data can be rebuilt; a typed challenge when it is large or blind. The curate
  apply is the only two-step one: a `dry_run: true` call reports "N memories
  match" before the word CURATE arms the real call, and a failed dry run leaves
  the apply disarmed.
- **The page never guesses a record.** The delete flow reads the memory before
  it shows anything, and an id that no readable surface resolves deletes
  nothing. It prefers the host's read-only `memory.get {id}` operation, whose
  rejected lookup (HTTP 400) is shown as a distinct "no memory with this id"
  notice; the review queue, the pending queue and the cortex ask surface remain
  the fallback for a host that does not declare that operation.
- **Nothing is stubbed.** An operation that moved is gone from its old surface,
  not copied there; an operation this release does not offer (`memory.clear`,
  `memory.prune`) is drawn nowhere at all.

## The artifact

`npm run bundle` produces the release output:

```
release/eidos-ui_v<version>.zip          the bundle, contents at the archive root
release/eidos-ui_v<version>.zip.sha256   its checksum (sha256sum format)
```

Inside the zip:

```
index.html      cortex.html      memory.html      metrics.html
ontology.html   people.html     settings.html   tools.html
assets/         the hashed JS, CSS, fonts and language chunks
manifest.json   name, version, commit, builtAt, entries, mounts
```

There is no wrapper directory: the archive root *is* `dist/`, so a host can
serve it or unpack it without stripping a prefix. `manifest.json` is how an
artifact describes itself — which build a binary is serving, and where its
entries expect to be mounted:

```json
{
  "name": "eidos-ui",
  "version": "0.9.0",
  "commit": "…",
  "builtAt": "…",
  "entries": ["index.html", "cortex.html", "memory.html", "ontology.html", "people.html", "settings.html", "tools.html", "metrics.html"],
  "mounts": { "chat": "/", "cortex": "/cortex/", "memory": "/memory/", "metrics": "/metrics/", "ontology": "/ontology/", "people": "/people/", "settings": "/settings/", "tools": "/tools/" }
}
```

The bundle is self-contained by test, not by hope: `scripts/check-assets.mjs`
runs at the end of every build and fails it if an HTML or CSS reference names a
missing file, points at the network, or if the bundled Geist faces (both
families) are absent.

### How a host serves it

`base: "./"` makes every asset URL relative, so a page works under any prefix.
The cortex view carries `<base href="/" data-cortex-base>`; its host rewrites
that tag with the prefix it stripped (the cortex view is mounted with its
`/cortex` prefix removed), so the page resolves its assets, its routes and its
API against `/cortex/`. The other framed pages (memory, people, ontology, tools, metrics and settings)
have no `<base>` tag because their mounts always end in `/`, and
`src/lib/client.ts` treats a page's base as a directory, so `api/manage` cannot
fall out of `/settings/`.

### How eidos serves it

| Mount | Go package | Entry |
|---|---|---|
| `/` (and the router's NotFound fallback) | `server/chat` | `index.html` |
| `/cortex/*` (prefix stripped, `<base>` rewritten) | `server/cortex` | `cortex.html` |
| `/memory/*` | `server/memory` | `memory.html` |
| `/metrics/*` | `server/metrics` | `metrics.html` |
| `/people/*` | `server/people` | `people.html` |
| `/ontology/*` | `server/ontology` | `ontology.html` |
| `/settings/*` | `server/settings` | `settings.html` |
| `/tools/*` | `server/tools` | `tools.html` |

`internal/ui` embeds the release zip and opens it with `archive/zip`; `ui.FS()`
is the `fs.FS` those packages serve from. Refreshing the copy is `make ui`
in the eidos repository (`npm ci && npm run bundle`, then the zip is copied to
`internal/ui/eidos-ui.zip`). A plain `go build` needs no Node and no network.

When the operator token is set, every framed page and every write endpoint is
behind it. The host's gate (`internal/access`) answers the browser with a small
sign-in form and trades the token for an HttpOnly `eidos_admin` cookie, so the
framed pages never see or store the token themselves. The chat's `/agui` run and `/api/reflect` are the exception: they are
guarded per request, so the chat sends `X-Eidos-Token` from
`localStorage.eidos.adminToken` and prompts once on a 401. Read endpoints stay
open, which is why the host binds to loopback by default.

## Layout

```
src/
├── chat/          the conversation page
├── cortex/        the cortex view (api/, components/, connection/, lib/, pages/)
├── memory/        the memory page (components/, lib/, pages/)
├── metrics/       the metrics page (api/, components/, lib/, pages/)
├── ontology/      the ontology page (api/, components/, lib/, pages/)
├── people/        the people view (components/, lib/, pages/)
├── settings/      the console (lib/, pages/)
├── tools/         the tools page (lib/, pages/)
├── components/
│   ├── ui/        shadcn/ui primitives
│   ├── ai-elements/  chat building blocks (message, reasoning, tool, …)
│   ├── ai/        the shared markdown and code-block renderer
│   ├── shell/     the frame: FrameBar, wordmark, theme and language toggles
│   ├── manage/    the generic operation form
│   └── page.tsx   the padded content column
├── lib/           the shared layer: client, i18n, theme, frame, viewText, confidentiality, classification, manage, memory, people, peopleText, cortex-types, time, useNow, useIsNarrow, utils
├── assets/        the shared favicon every entry links to
└── index.css      the whole design system
```

What the apps share is the shared layer, not each other. An app imports only
its own alias and the shared `@`; no app imports another. Path aliases say which
half an import belongs to:

| Alias | Resolves to |
|---|---|
| `@` | `src` — `components/ui`, `components/ai-elements`, `lib` |
| `@chat` | `src/chat` |
| `@cortex` | `src/cortex` |
| `@memory` | `src/memory` |
| `@metrics` | `src/metrics` |
| `@ontology` | `src/ontology` |
| `@people` | `src/people` |
| `@settings` | `src/settings` |
| `@tools` | `src/tools` |

One language and one theme hold across every page: `src/lib/theme.ts` and
`src/lib/i18n.ts` store the choice under `cortex.view.mode` / `cortex.view.lang`
(falling back once to the pre-rename `cortex.liveview.*` keys), and the entry
HTML applies it before first paint. `?mode=` and `?lang=` override for one load.
`src/lib/frame.ts` is the one table of framed pages and their relative links;
`src/lib/viewText.ts` holds the words the frame uses. The chat's own
`src/chat/index.css` bends the shared palette for a conversation page; the other
apps' CSS files are empty hooks.

`src/index.css` is the design system: a near-white violet-tinted paper and a
near-black violet ground, a blue-violet primary (`oklch(0.5565 0.2430 261.9529)`
light, `oklch(0.6449 0.2024 288.1131)` dark), Geist for headings and body (Geist
Mono only for identifiers), a 6px default radius, the shadow scale, and the
meaning-carrying colours (change op, activity kind, contract grade, connection
state) with per-theme tinted backgrounds. Changing a token there changes every
page.

## Development

Requires Node **>= 22.12** (CI pins Node 24 via `.nvmrc`) and the Info-ZIP `zip`
binary for bundling (present on GitHub's ubuntu runners and most machines).

```bash
npm ci
npm run dev         # http://localhost:46379 — every entry, by its path
npm run typecheck   # tsc -b --noEmit
npm test            # vitest run (node environment, pure-logic tests)
npm run build       # tsc -b + vite build + the self-containment check -> dist/
npm run bundle      # build + manifest + release/eidos-ui_v<version>.zip + sha256
```

The dev server proxies per path: `/agui`, `/api/info`, `/api/stats`,
`/api/steer`, `/api/subagents`, `/api/conversations`, `/api/proactive`,
`/api/voice`, `/cortex`, `/memory`, `/metrics`, `/people`, `/ontology`,
`/settings` and `/tools` go to a running `eidos serve` (`EIDOS_PORT`, default
8080); the rest of `/api` goes to the cortex API's own dev server
(`CORTEX_VIEW_PORT`, default 46377). `eidos serve` is the integration path: it
mounts all eight pages at their real URLs.

Vitest runs in a Node environment over `src/**/*.test.ts`, so the tests are pure
logic — parsing, URL options, wire-shape mapping, formatting, state transitions —
and no test needs a browser. The typecheck is the other half of the gate; the two
run together on every commit.

## Releases

Versions are the project's own semver, independent of eidos's: the first release
is `v0.1.0`. A release *is* a tag whose name matches `package.json`'s version.

Pushing a tag `vX.Y.Z` runs `.github/workflows/release.yml`:

1. calls the reusable CI workflow (`.github/workflows/ci.yml`) on the tagged
   commit — typecheck, tests and a real bundle — so a release cannot exist for a
   commit that did not pass;
2. refuses a tag that is not `vMAJOR.MINOR.PATCH` or that disagrees with
   `package.json`;
3. runs `npm run bundle` and creates the GitHub release (or updates an existing
   one) with `eidos-ui_v<version>.zip` and its `.sha256` attached.

Every branch push and pull request runs the same CI workflow, so the bundle path
is exercised on the commit rather than on the tag. There is no publish to npm:
the zip is the deliverable.

## License

MIT — see [LICENSE](LICENSE). The eidos host is MIT as well; the pages are part
of that project, not a separately licensed product.
