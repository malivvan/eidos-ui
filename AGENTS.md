# AGENTS.md

Guidance for anyone — human or AI agent — modifying eidos-ui. This file is the
contract for this repository; follow it unless a change deliberately rewrites
it.

## What this repository is

The web interface of [eidos](https://github.com/malivvan/eidos), as one Vite +
React + TypeScript + Tailwind 4 + shadcn/ui project with eight entries. It builds
into a single self-contained bundle and publishes it as one zip. The eidos Go
binary embeds that zip; it never reads this repository's source.

The two repositories meet at exactly two things: the **release zip** (its
contents and `manifest.json`) and the **host API** the pages call. Everything
else here is this project's to decide.

## Commands

```bash
npm ci              # install exactly what package-lock.json pins
npm run dev         # dev server on :46379, proxying to eidos serve / the cortex API
npm run typecheck   # tsc -b --noEmit
npm test            # vitest run
npm run build       # production build + the self-containment check -> dist/
npm run bundle      # build + release/eidos-ui_v<version>.zip + .sha256
```

`npm run bundle` needs the Info-ZIP `zip` binary and Node >= 22.12. There is no
npm publish step: the zip is the deliverable.

## Architecture

```
index.html    -> src/chat       the conversation page            served at /
cortex.html   -> src/cortex     the cortex view                  served at /cortex/
memory.html   -> src/memory     the memory browser               served at /memory/
metrics.html  -> src/metrics    the brain metrics + telemetry    served at /metrics/
people.html   -> src/people     the people view                  served at /people/
ontology.html -> src/ontology   the ontology page                served at /ontology/
settings.html -> src/settings   the operator console             served at /settings/
tools.html    -> src/tools      the tool catalog + MCP servers   served at /tools/
```

- `src/chat`, `src/cortex`, `src/memory`, `src/metrics`, `src/people`, `src/ontology`, `src/settings`, `src/tools` are the eight apps. An app
  may import the shared layer (`@`) and its own alias; **no app imports another**.
- `src/lib` is the shared layer: `client.ts` (fetches against `document.baseURI`),
  `i18n.ts`, `theme.ts`, `frame.ts` (the framed pages and their relative links),
  `viewText.ts`, `confidentiality.ts`, `classification.ts`, `manage.ts`,
  `people.ts`, `peopleText.ts`, `memory.ts`, `cortex-types.ts`, `time.ts`,
  `useNow.ts`, `useIsNarrow.ts`, `utils.ts`, `ai-types.ts`.
- `src/components` is shared too: `ui/` (shadcn primitives), `ai-elements/`
  (chat building blocks), `shell/` (the top bar, wordmark, toggles), `manage/`
  (the generic operation form), `danger/` (the two destructive popups),
  `ai/` (the shared markdown renderer) and `page.tsx`. `src/assets` holds the shared
  favicon every entry links to.
- `src/index.css` is the entire design system. The chat's `index.css` bends the
  shared palette for the conversation page and carries that page's own component
  classes (transcript rows, reasoning, tool cards, composer, welcome), because
  the conversation is one design carried over whole from reasonix's chat
  (decision 20); the other apps' are empty hooks for anything one page alone
  needs.
- `src/cortex/connection` is the cortex view's SSE client; `src/cortex/api` holds
  the API wrappers, and the wire shapes the Go host answers live in
  `src/lib/cortex-types.ts` so the people view can read them without importing
  the cortex app.

## Absolute rules

- **No network fetches at runtime.** Fonts, icons, scripts and styles are bundled;
  a CDN reference fails `npm run build` via `scripts/check-assets.mjs`. A page
  must render offline from the bundle.
- **Relative, mounted-relative URLs.** The framed pages (cortex, memory,
  metrics, people, ontology, settings, tools) resolve assets through Vite's `base: "./"` and API calls through
  `apiUrl()` in `src/lib/client.ts`, never an absolute `/api/...`; they must work
  under any prefix. The chat is served at the site root by contract and calls
  `/agui`, `/api/info`, `/api/conversations` and `/api/proactive` there.
- **The host owns the API and the semantics.** The console renders the operation
  schema the host sends and posts it back; it re-implements no validation, cap,
  drift gate or event behaviour. The cortex view reads; it writes nothing.
- **One language and one theme across all eight pages**, stored under
  `cortex.view.mode` / `cortex.view.lang` (with a one-release fallback to
  `cortex.liveview.*`).
- **`dist/` and `release/` are generated.** Never hand-edit them; regenerate with
  the npm scripts.
- **Keep the tests and the typecheck green.** They are the release gate; a tag
  cannot publish a commit that failed them.
- **Work in `master`**, one commit per change, with a descriptive message. The
  default branch is not `main`.

## Decisions

Binding decisions for this project. Each is deliberately numbered; a later
decision may supersede one, but only by saying so and editing the entry.

1. **A separate repository, one project, eight entries.** The frontend is
   `github.com/malivvan/eidos-ui`, independent of the eidos Go repository. Eight
   HTML entries share one install, one build, one design system and one output
   directory (`dist/`). The host's boundary is the release zip and the API; it
   has no copy of this source.

2. **The shared layer, not shared apps.** The i18n and theme stores, the top bar
   and toggles, the fetch helpers, the content column and the frame's page table
   are shared (`@`, `src/lib`, `src/components`). Apps do not import each
   other's modules: an app's alias (`@chat`, `@cortex`, `@memory`, `@metrics`, `@people`, `@ontology`, `@settings`, `@tools`)
   says which half an import is from, so a dependency that crosses apps is
   visible in review.

3. **The mount contract.** A framed page is served under a prefix and resolves
   everything against it: Vite emits relative asset URLs; the cortex view's
   `<base href="/" data-cortex-base>` is rewritten by its host with the mount
   prefix; the memory, metrics, people, ontology, settings and tools pages rely on
   their mounts ending in `/`; and `src/lib/client.ts` makes a base a directory before
   resolving `api/...`
   so a page reached without its trailing slash cannot fall out of its mount.
   Their API URLs are built from `document.baseURI`. The chat is the exception
   by contract: it is the root page, so its `/agui`, `/api/info`,
   `/api/conversations` and `/api/proactive` are root paths.

4. **A self-contained bundle is a tested property.** `scripts/check-assets.mjs`
   ends every build: every local reference in the built HTML and CSS must
   resolve inside `dist/`, nothing may point at the network, and the bundled Geist
   and Geist Mono faces must be present. A missing font or a CDN link fails the
   build, not the page.

5. **Bundling stays on Vite/rolldown.** `npm run build` is `tsc -b`, then
   `vite build`, then the asset check. esbuild was considered for the `bundle`
   step and deliberately rejected: Tailwind 4's pipeline is a Vite plugin, the
   eight HTML entries and the pinned `three` chunk are Vite's code-splitting, and
   a second bundler would duplicate a working configuration and produce a
   differently shaped bundle from the one every test and host already exercises.
   The release needs a zip of the *tested* build, not a second build.

6. **The zip is the release output.** `npm run bundle` writes
   `release/eidos-ui_v<version>.zip` with the contents of `dist/` at the archive
   root — no wrapper directory — plus `manifest.json`, and writes the archive's
   sha256 beside it. `manifest.json` carries `name`, `version`, `commit`,
   `builtAt`, `entries` and `mounts`; it is how an artifact says which build it
   is and where its pages expect to be mounted. The archive is produced with the
   Info-ZIP `zip` binary (`-X`, sorted file list) rather than a JavaScript
   reimplementation, so the format is the tool's and the input is stable.

7. **Releases are tag-driven and test-gated.** A release is a tag named
   `vMAJOR.MINOR.PATCH`. `.github/workflows/release.yml` calls the reusable CI
   workflow for the tagged commit first, then refuses a tag that does not match
   `package.json`'s version, then runs `npm run bundle` and attaches the zip and
   its `.sha256` to the GitHub release (creating it, or updating an existing one
   with `--clobber`). Every branch push and pull request runs the same CI
   workflow (typecheck, tests, and a real bundle), so the release path is
   exercised on the commit rather than discovered on the tag.

8. **Versions are this project's own.** eidos-ui versions independently of
   eidos: the first release is `v0.1.0`, and the tag must equal
   `package.json.version`. A host that needs to name the interface it carries
   reads the release tag or the zip's `manifest.json`, not a shared version
   number.

9. **The host embeds the zip; the source stays here.** In the eidos repository,
   `internal/ui` carries one file, `eidos-ui.zip`, and serves it through
   `archive/zip` as an `fs.FS`; `server/chat`, `server/cortex`, `server/memory`, `server/metrics`,
   `server/people`, `server/ontology`, `server/settings` and `server/tools` serve one entry each. `make ui` in that repository rebuilds
   from this project and refreshes the zip. Nothing in Go reads this tree, and
   `dist/` is not committed here: the zip is the handover.

10. **The pages own no state or rules.** The settings console is a renderer of
    the host's operation schema and a same-origin poster; the cortex view is a
    reader; the tools page edits only the MCP server list through the host's
    endpoints. Validation, caps, drift gates, event emission and persistence
    live in the host. A page may explain or present a rule; it must not become a
    second implementation of it.

11. **The frame.** The top bar names the seven framed pages in one order —
    **Memory** (`/memory/`), **Graph** (`/cortex/`), **People** (`/people/`),
    **Ontology** (`/ontology/`), **Tools** (`/tools/`), **Metrics** (`/metrics/`)
    and **Settings** (`/settings/`) — and links between them relatively, so a
    host prefix keeps working. The chat lives at the site root reached through
    the wordmark and draws no bar of its own; the seven framed pages draw the
    same one, with the collapsed menu below 1280px. The Cortex page is one
    graph view (Activity and Recalls open as drawers); the Ontology and Metrics
    readings are top-level pages, and the old Cortex sub-routes redirect to
    them or to the Graph drawer.

12. **One theme, one language, across pages.** Both choices persist in
    `localStorage` under `cortex.view.mode` / `cortex.view.lang`, are applied
    before first paint by the entry HTML, and can be overridden per link with
    `?mode=` / `?lang=`. The legacy `cortex.liveview.*` keys are read once so a
    saved choice from before the rename survives; keep that fallback while the
    shim is promised. The entry HTML repeats the key and the rule inline because
    it must run before the app loads: change it together with `lib/theme.ts` and
    `lib/i18n.ts`, never one side alone.

13. **The operator token is the host's.** When the host configures one, the
    framed pages and every write endpoint answer 401 without a session. The host
    (`internal/access`) serves a sign-in form and trades the token for an
    HttpOnly `eidos_admin` cookie, so these pages never see or store it. The
    chat's `/agui` and `/api/reflect` are guarded per request instead: the chat
    sends `X-Eidos-Token` from `localStorage.eidos.adminToken`, prompting once on
    a 401. Reads stay open. The UI never invents an authentication scheme of its
    own.

14. **Invariants that cross the repository boundary are stated on both sides.**
    The ontology page polls at `ONTOLOGY_MS` (30 000 ms); the host declares the
    same value as `cortex.OntologyInterval`. The two repositories cannot read each
    other's source, so each side pins the number in its own tests and its comment
    names the other side. The same holds for the mount table (repeated in
    `manifest.json`) and for the API paths the apps call.

15. **Tests are logic tests.** Vitest runs in a Node environment over
    `src/**/*.test.ts`. Test the pure functions — URL options, wire-shape mapping,
    formatting, state transitions — and keep DOM-dependent code thin. Pair the
    tests with `npm run typecheck`; both must pass before a commit.

16. **License and attribution.** The project is MIT (`LICENSE`), the same license
    as eidos. The pages are part of that project, not a separately licensed
    product; keep the license file when files move between the two repositories.

17. **The people view is a reader and a feature home, not a second backend.**
    `people.html` is mounted at `/people/` and is one document: the roster is the
    page, and `?id=` opens one person, so the host needs no SPA fallback. It reads
    the cortex view's `/api/graph` and `/api/entity`, and the console's own
    `../settings/api/manage` operations; it invents no endpoint and re-implements
    no rule. The roster merges graph person nodes with the profile ids named by
    `rel.interpersonal.list`, keeps an unresolved profile rather than dropping an
    edge, and marks partner/family and trust above 0.50 as operator-gated. A
    person's page owns the interpersonal edge controls, the consent records and
    the read-only pointer to revocation, the memories the classification queue
    already exposes, and the sharing policy. Operations a host does not expose
    are annotated as unavailable, never rendered as a broken control. The
    roster also has a Merge people panel: choose the profile to retire and the
    survivor from rows with a profile id; a person's page offers the same
    one-way merge. Both call `rel.merge` and read profile ids from `person:<id>`
    nodes, including legacy generated `rel-<uuid>` ids. The console keeps only
    the operations it still owns; `rel.*`, `consent.*`,
    `confidentiality.*` and `settings.save.sharing` are filtered out there and
    live in their feature homes.

18. **Memory and ontology are feature homes, not new backends.** The memory
    page reads the only listable memory surfaces the host exposes —
    `confidentiality.review` and `memory.pending` — plus the cortex ask surface
    for search; it invents no general memory list and says so. Its write path
    keeps `memory.remember` intact and offers `confidentiality.classify` as a
    second explicit step, because remember takes no confidentiality arguments. A memory's detail keeps the
    content dominant with its provenance in one smaller column beside it; the
    content toggles into an editor and the confidentiality level is a select
    inside provenance, and both commit only through an explicit save. Every
    provenance value copies on click, and a memory id is always rendered, never
    an input: where the page has already identified the record, the generic
    operation form draws the id as its value. The memory, episode, knowledge,
    opinion, behavior, conflict, embedding,
    reflection, cache, lifeboat, recovery, action-log and proactive operations
    live there, grouped by intent; the classification review queue and its
    `confidentiality.*` operations are on the Classification tab
    (`?tab=classification`), and its `confidentiality.bulkDefault` form sits in
    curation. Settings keeps configuration — with Models as its own section
    after Identity and no Sharing & Consent section — and the Destructive
    Actions controls. The ontology page is a reader of the ontology and graph
    APIs: the model and versions moved out of Cortex, the instances browser
    replaces `/cortex/entity`, and old Cortex routes redirect to the sibling
    mount. Its Draft mode explains what the proposal is and what to do next;
    the review section renders each group's question and each item's detail and
    evidence, plus the derivation notes. Neither page writes to the graph.

19. **Destructive actions live in one place, behind one of two frictions.**
    An operation whose effect removes data, or overwrites it beyond recovery, is
    drawn only in Settings → Destructive Actions: never by the generic operation
    form, and never on a feature home. `src/lib/destructive.ts` is the one list
    of those operations and their tier, and the section collects them wherever
    the host grouped them. A small or rebuildable blast radius asks a plain
    yes-popup (`components/danger/YesPopup`); a large or blind one asks for a
    phrase only the record or the form itself can supply
    (`ChallengePopup`), and the phrase rules are pure functions pinned by tests.
    The single-memory delete is the strictest flow: the page reads the memory
    first — through the host's read-only `memory.get {id}` operation, with the
    review queue, the pending queue and the cortex ask surface as the fallback
    for a host that does not declare it — shows the record verbatim, and asks for
    the first five words of its content (the whole text under five words; the id
    when there is no content). A lookup that resolves nothing deletes nothing,
    and the form never deletes blind. Reads and ordinary writes stay where they
    are; a conflict decision stays an ordinary explicit-submit write because
    history makes it auditable. `memory.clear` and `memory.prune` are
    deliberately offered nowhere: their blast radius is the whole memory store,
    not a record, and no page-level confirmation can scope it.

20. **The chat page is a port of reasonix's served chat, on eidos's own
    architecture.** reasonix (`internal/serve/index.html`) draws a conversation
    as a reading column rather than a messenger: no bubbles, the reader's turns
    are a warm `›` and their words, the companion's are plain prose at 760px,
    reasoning folds away behind a "thinking" toggle, and every tool call is one
    card carrying the tool's name, the argument it is about, a running/done
    badge, a copy action and a collapsible body. The composer is one rounded
    accent-bordered card with a caret, a textarea that grows to 140px and a
    send button that is a stop button while a turn runs; the toolbar above it
    carries the turn's state as a dot and a word. This page keeps that design
    and nothing of that page's plumbing: the transport stays AG-UI
    (`lib/agui.ts`, `lib/sse.ts`), the transcript model stays
    `lib/useEidosChat.ts`, and voice, the proactive badge, the event log, the
    export and the theme/language tokens stay eidos's. `--primary` on this page
    is reasonix's warm accent (`oklch(0.68 0.16 38)`) rather than the shared
    violet, and the ground is deeper; both are page-local tokens.
    **Steering is part of the port.** A message typed while the companion is
    answering is guidance for the run in flight, not a second turn: it goes to
    `POST /api/steer` and the host queues it on the runner
    (`EnqueueUserMessage`), which appends it at the next safe boundary — after
    the tool round in flight, before the next model request — so nothing is
    interrupted and nothing is said twice. A run that has already ended answers
    404 and the page says the message was not delivered rather than letting it
    vanish. The page also gained the stop control the design implies: a turn the
    reader cancels is not an error, so it keeps what was said and reports
    nothing.
    **Amended 2026-12-14 (Reasonix Studio density and live readouts).** The chat
    page now follows Reasonix Studio's dense action-row chat rather than the old
    served page: the reader's turns are right-aligned warm bubbles (no caret
    glyph), a tool call is one compact line — status icon, name, subject,
    line-count or `args` notice **in the first line**, live seconds counter,
    running/done badge, copy and chevron — and the body folds below it. A running
    tool call and the turn status show wall-clock seconds counting up. The
    toolbar above the composer carries a runtime readout strip: tokens/second
    (live estimate from streamed text while running, the provider's last-call
    value once settled), cache percentage and context percentage, each with a
    hover card showing the deeper numbers (last prompt/cached/completion tokens,
    cumulative cache accounting, window occupancy and model), fed by the host's
    read-only `GET /api/stats`. A user-role `TEXT_MESSAGE_*` stream from the host
    (the AG-UI echo of a consumed steer) is ignored by the hook as a companion
    answer because the page already shows its own steering bubble; an accepted
    steer also enters the exported transcript, and the dev proxy routes
    `/api/steer`, `/api/stats`, `/api/proactive` and `/api/voice` to eidos.

21. **A stalled turn reads as a stall, with a one-way escape.** The server's
    stall guard ends a silent model call with a `RUN_ERROR` naming the silence
    (`the model sent nothing for 45s`, `modelStallTimeout`, `stall guard`), and
    the page's own silence watchdog aborts a stream that sent no bytes. Both are
    classified by `chat/lib/errors.ts` into one message and one hint
    (`The conversation is very long — start a new conversation to keep going.`),
    and the footer shows that hint beside a visible **New conversation** button.
    Neither path auto-retries: a retry would re-enter the same stall (and the
    host's idempotency would make the duplicate-answer question moot only
    because nothing would arrive). The watchdog ordering is pinned by comment
    and constants: `SILENCE_LIMIT_MS = 60_000` sits above the server's clamped
    stall bound (`config.DefaultClientWatchdog` 60s, narrowed by `cmd/serve.go`
    `stallBound` to 55s), and the 15s heartbeat keeps a live prefill from
    tripping the watchdog before the server's diagnosis arrives.

22. **The Settings console renders a checklist field for per-tool enable maps.**
    The schema-driven console gained one field type beyond text/textarea/number/
    bool/select/strings: `checklist`, which draws the field's `options` as a row
    of checkboxes and submits the selected names as an array (an empty selection
    is sent as `[]`, never omitted). The host's `fileToolsEnabled` knob uses it;
    unknown field types still degrade to text. New governance group labels
    (Network, Filesystem, Approval, Terminal, Agent) are in the console's strings
    table, while the host remains the owner of every knob and rule.

23. **Plan cards are reviewed from chat, by the operator only.** A `plan` tool
    call or a planner `spawn_subagent` result is parsed by `chat/lib/plan.ts`
    for its stored plan id, objective, step count and status. When the plan is
    pending, the tool card shows **Accept plan** and **Reject** actions that post
    the admin-token-gated `codex.plan.accept` / `codex.plan.reject` console
    operations through `/settings/api/manage` (with the same one-shot token
    retry as `/agui`), and the resulting state is shown on the card. The model
    never approves its own plan; a running planner or executor is still one
    ordinary observable tool card with its seconds counter and result body.

## Inherited product decisions

These come from the eidos AGENTS.md and describe the interface this project
draws; they are not re-litigated here, only kept:

- **The interface is embedded** (eidos Decision 9): the binary serves the built
  pages, with no Node at build or run time.
- **The cortex view is the read frontend** (51, 61): every component is a node
  the graph draws and the inspector explains; management is not a view of the
  graph.
- **Administration is the console** (53, 64): operations are a declarative
  schema rendered as forms, not a CLI in the browser.
- **The frame has seven points** (64, 66, extended by this repository): the
  cortex view, the memory page, the metrics page, the people view, the ontology
  page, the tools page and the settings console, each a page of its own with a
  relative link to its siblings; the chat is the root page.
- **The library view is gone** (67): the graph is the reading room; do not
  reintroduce a second renderer of the same snapshot behind a `?view=` switch.
