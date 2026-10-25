# Project overview

## What it is

**TikTok Repost Remover** — a Chrome MV3 extension (store-published through `1.2.0`; `1.3.0` adds the
paid unlock below and is pending store submission) that removes reposts ("Compartidos") from the
signed-in user's own TikTok profile, one verified click at a time. Plain JavaScript, no bundler, no
build step, no own backend server, no telemetry. Localized `en`/`es`.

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

- The Chrome Web Store upload zip must contain **only**: `manifest.json`, `content.js`, `license.js`,
  `popup.html`, `popup.js`, `icon16.png`, `icon48.png`, `icon128.png`, `icon512.png`, `_locales/`.
  Never `odd/`, `tests/`, `dev/`, `scripts/`, `README.md`, `PRIVACY.md`, `LICENSE`, `.claude/`,
  `dist/`, `graphify-out/`, `.atl/`, `node_modules/`.
- `npm run pack` (`scripts/pack.js`) builds that exact zip as
  `tiktok-repost-remover-v<version>.zip` at the repo root (version read from `manifest.json`),
  via the Windows-builtin `tar.exe` (bsdtar, `C:\Windows\System32\tar.exe`) in zip mode
  (`-a -c -f`). The zip is gitignored (`*.zip`).
- `dist/` is a stale, gitignored build artifact — do not treat it as source of truth.
- `dev/` (popup state preview, see `dev/README.md`) and `scripts/` are developer-only and never
  shipped.
- ODD feature docs (task tracking for Organic Driven Development work) live in `odd/tasks/`.

## Paid model (v1.3.0)

- 100 free removals per browser profile, a lifetime counter (`lifetimeRemoved` in
  `chrome.storage.local`) that never resets on its own and is also mirrored (max-merged) to
  `chrome.storage.sync`, so it can survive a reinstall when Chrome sync is on.
- Then a one-time **$2.99** payment via **Lemon Squeezy** (merchant of record) unlocks unlimited
  removals forever; the license key is pasted into the popup and activated/revalidated through
  the Lemon Squeezy License API. Revoked only on refund/chargeback (`license_key.status ===
  "disabled"`); never expires otherwise.
- Storage keys of note (all in `chrome.storage.local`, the two marked * also mirrored to
  `chrome.storage.sync`): `lifetimeRemoved`*, `license`* (key/status/instanceId/validatedAt),
  `checkoutOpenedAt` (awaiting-payment detection in the popup), plus the pre-existing language
  preference, run mirror, and rating-prompt-seen flag.
- Network: the extension's only external calls are from the popup to `api.lemonsqueezy.com`
  (license activation on explicit user action, and revalidation roughly once a week for an
  already-active license). `content.js` never calls `fetch`; removal never blocks on network.
  See `PRIVACY.md` for the full policy.

## Safety invariant (non-negotiable)

Click the repost control only when the video is verified as currently reposted; never click it twice without
re-reading state; count a removal only after the state reads not-reposted. This invariant is the reason
`verifyRemoval()` / `removeCurrentRepost()` are gated the way they are — see `odd/tasks/verified-repost-removal.md`
for the incident that made it explicit.

See `docs/project/STATUS.md` for current implementation progress and open decisions, and
`odd/tasks/paid-unlock.md` for the full task breakdown behind the paid model above.
