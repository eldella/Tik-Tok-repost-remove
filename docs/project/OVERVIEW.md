# Project overview

## What it is

**TikTok Repost Remover** — a Chrome MV3 extension (store-published, current version `1.2.0`) that removes
reposts ("Compartidos") from the signed-in user's own TikTok profile, one verified click at a time. Plain
JavaScript, no bundler, no build step, no backend, no telemetry server. Localized `en`/`es`.

## Architecture map

### `manifest.json`

- Manifest V3. Permissions: `activeTab`, `storage`, `scripting`. `host_permissions`: `tiktok.com` only.
- No background service worker.
- `popup.html` as the action popup.
- `content.js` injected at `document_idle` on TikTok pages.
- `default_locale: "en"`; name/description resolved through `__MSG_appName__` style keys in `_locales/en`
  and `_locales/es`.

### `content.js` (~1656 lines)

The content script owns all TikTok DOM interaction. Key parts:

- `SELECTORS`, `SPEED_PRESETS`, `I18N` — static config/lookup tables near the top of the file.
- State machine: `mainLoop` / `mainLoopBody` drive one grid-driven removal loop at a time, plus a rescue
  queue for items that could not be verified on the first pass.
- `verifyRemoval()` (~L695–724) — the only source of truth for "did this removal actually work": a repost is
  verified removed only when the repost tag reads *not reposted* on two separate reads.
- `removeCurrentRepost()` (~L735–756) — issues the single click, gated on the state already read by
  `verifyRemoval`/the caller; never clicks blind.
- Run counter: `removed++` (~L1181) is per-run and reset by `resetRunState()` (~L852), so a stopped/restarted
  run never carries a stale count.
- `chrome.storage.local` run mirror: key `runMirror` (`MIRROR_KEY`, ~L896), written through
  `writeMirror()`/`flushMirror()` (~L925–949), so a page reload can report a run as "interrupted" instead of
  silently losing it.
- Diagnostic, read-only DOM probe: `probeDom()` (~L1366) exposed as `window.__repostRemoverProbe` (~L1557) —
  inspects live repost-control state without clicking anything.
- Message listener (~L1559–1655): `chrome.runtime.onMessage` handling `START`, `STOP`, `SET_LANG`,
  `SET_SPEED`, `STATUS`, `PROBE`.

### `popup.js` (~496 lines)

- `UI` table drives popup i18n (en/es).
- Donation links: PayPal, Ko-fi, DolarApp (multi-currency).
- Polls the content script's `STATUS` every 800 ms while a run is active.
- `sendToContent()` (~L287–301) — messages the active tab's content script, with an `executeScript`
  re-injection fallback if the content script isn't loaded yet.
- Shows a Chrome Web Store rating prompt after 5 successful removals.

### `tests/`

- Runner: Node's built-in `node --test`, with jsdom and `@sinonjs/fake-timers`.
- Harness: `tests/helpers/harness.js` loads `content.js` into a `vm` against a fake DOM.
- Fixture: `tests/helpers/tiktok-fixture.js` models the observed TikTok Cinema Mode DOM.
- Test files cover removal behavior, the fixture itself, tab/grid detection, and the harness.
- Run with `npm test`.

### Packaging

- The Chrome Web Store upload zip must contain **only**: `manifest.json`, `content.js`, `popup.html`,
  `popup.js`, icons, `_locales/`. Never `odd/`, `tests/`, `README.md`, `LICENSE`, `.claude/`, `dist/`,
  `graphify-out/`, `.atl/`.
- `dist/` is a stale, gitignored build artifact — do not treat it as source of truth.
- ODD feature docs (task tracking for Organic Driven Development work) live in `odd/tasks/`.

## Safety invariant (non-negotiable)

Click the repost control only when the video is verified as currently reposted; never click it twice without
re-reading state; count a removal only after the state reads not-reposted. This invariant is the reason
`verifyRemoval()` / `removeCurrentRepost()` are gated the way they are — see `odd/tasks/verified-repost-removal.md`
for the incident that made it explicit.

## Planned: v1.3.0 — paid unlock

- 100 free lifetime removals, then a one-time **$2.99** lifetime unlock for unlimited use.
- Payment processor: **Lemon Squeezy** (license-key based: License API `activate`/`validate`), because the
  owner does not currently have Stripe access. No own backend server is introduced — the extension calls the
  Lemon Squeezy License API directly.
- See `docs/project/STATUS.md` for current implementation progress and open decisions.
