# Project status

## Current stage

v1.2.0 was live on `main` but **broken for users since TikTok restructured Cinema Mode**: the
repost-tag/repost-action-tag elements moved out of the per-item row, so the extension found 0 reposts to
remove. **Root cause confirmed live on the owner's real account, fixed, and packaged as v1.2.1**
(`fix/repost-tag-overlay`, commit `534f749`, built from `main`, zero payment code) —
**v1.2.1 is live on the Chrome Web Store** (listing updated 2026-12-17). Merged to `main` and pushed on 2026-12-26.
A comment from about 2026-12-22 still reports everything going to rescue: see the open `ERRORS.md` entry.

**v1.3.0 (paid unlock)** is implemented on `feat/paid-unlock` and still **paused until the owner has the
Lemon Squeezy payment gateway ready** — unrelated to the fix above, but it now also carries the same
repost-tag fix since it shares the same bug.

## Active branch

`feat/paid-unlock` (checked out), including the repost-tag/repost-action-tag fix. Branched from
`fix/report-grid-items-without-tag` @ `812dab2`.

A separate branch, `fix/repost-tag-overlay` (from `main`, no paid-unlock code), carries the same fix
(`534f749`) and is what the v1.2.1 zip was built from.

All three branches are on `origin` (public repository) since 2026-12-26. `main` was
fast-forwarded to `534f749` (v1.2.1); the other two branches are not merged.

## Done

- v1.2.0 shipped: verified single-click removal, honest run accounting, Compartidos tab/grid detection,
  grid-reposts-without-tag reporting, jsdom test harness (`npm test`).
- Project-memory scaffolding: `docs/project/*`, root `CLAUDE.md`, `.claude/settings.json` hooks.
- **Repost-tag/repost-action-tag fix (2026-12-16/17)**: TikTok moved these out of the per-item Cinema
  Mode row into a shared overlay container; `readRepostTags()` now reads them scoped to the cinema root
  (via a new `singleMatch` helper that refuses to guess when more than one instance exists) instead of
  scoped to the row. Confirmed live on the owner's account before and after the fix. See
  `docs/project/ERRORS.md` (2026-12-16 entry) for the full symptom/cause writeup.
  - Applied on `feat/paid-unlock` (142/142 tests) and ported + committed on
    `fix/repost-tag-overlay` (from `main`, 64/64 tests — that branch's own older test suite).
  - Packaged as `tiktok-repost-remover-v1.2.1.zip` (verified: 13 files, no `license`/`lemon`/`paywall`/
    `checkout`/`FREE_LIMIT` strings anywhere in the package).
  - English changelog text for the Chrome Web Store "What's New" field was drafted and handed to the
    owner in chat (not persisted to a file).
- v1.3.0 paid unlock (feature doc `odd/tasks/paid-unlock.md`, local-only):
  - T1 `license.js`: Lemon Squeezy License API activate/validate, never throws, 429/5xx transient.
  - T2 lifetime counter + free-limit gate in `content.js` (100 free, never resets per run/reload).
  - T2b counter + license mirrored to `chrome.storage.sync` (max-merge); revoke only on `disabled`.
  - T3 popup paywall: "N gratis" / "Límite alcanzado" / PRO badge, unlock card, license activation,
    weekly revalidation.
  - T3b motion: limit emphasis, awaiting-payment mode, activation comet loader, reduced-motion paths.
  - T5 purchase UI fixes + DolarApp removed (PayPal + Ko-fi only). Paid moment is now Apple Pay–style:
    blurred grey backdrop, centered circle, self-drawing check, "¡Listo! Ya sos PRO".
  - T4 README pricing/activation, `PRIVACY.md`, locales, version 1.3.0, `npm run pack`.
- Dev tools: `dev/popup-preview.html` (all popup states), `dev/cdp-probe.mjs` (real-time motion check).

## In progress

- Waiting on the version and symptom details from the user who reported the rescue issue after v1.2.1
  (the extension's real-world removal flow was NOT exercised end-to-end through the packaged
  unpacked extension in Chrome — only via direct DOM/test verification — so a real run
  of the published version is still needed).

## Open question raised, not yet decided

- Owner asked whether the extension could auto-reload the page itself when it detects TikTok's player
  "stuck" (currently it just aborts with `cantClosePlayer` after `MAX_PLAYER_STUCK` and asks the user to
  reload manually). Confirmed technically feasible — the existing `chrome.storage` run-mirror already
  survives a reload and reports "X removed before" — but it's a new, surprising behavior (page reloading
  on its own) that wasn't implemented pending the owner's decision. Revisit if they confirm they want it.

## Feature request under evaluation (2026-12-20, not authorized yet)

A user asked to choose where removal starts (oldest first, or from a date) so old reposts can go while
recent ones stay. Today the loop always takes the first (newest) grid item (`getNextVideoLink()`).

- **Blocker:** the owner sees TikTok stop loading older reposts past some point (ERRORS.md 2026-12-20).
  If so, "oldest first" by scrolling the grid is impossible.
- **Proposed design:** split find from remove. (1) Read-only: page through TikTok's repost list endpoint
  with its cursor to collect video IDs. (2) Sort/filter. (3) Remove each by opening `/@user/video/ID`
  with the existing state-gated flow (safety invariant unchanged).
- **Dates:** the grid shows no repost date. A video ID carries its *publish* time (`id >> 32` = Unix
  seconds), so a date filter must be labeled "videos published before…", never "reposted before…".
- **Cheapest variant:** "keep the N most recent", which only works inside the loadable window.
- **Unverified, measurable without removing anything:** (a) whether the endpoint pages past where the
  grid stops; (b) whether the repost toggle works the same on the direct video page as in Cinema Mode.
- Owner replied to the user asking whether TikTok also gets stuck for them. Waiting on that answer.
  Suggested follow-up question: roughly how many reposts they have and where loading stops.

## Next (when the payment gateway is ready)

1. **Owner:** finish Lemon Squeezy identity verification; create product "Lifetime unlock" $2.99
   one-time, license keys on, activation limit **10**, no expiry; send checkout URL, `store_id`,
   `product_id` → fill `LS_STORE_ID`, `LS_PRODUCT_ID`, `CHECKOUT_URL` in `license.js`.
2. Owner sends a contact email → fill `TODO: contact email` in `PRIVACY.md`.
3. Manual test: load unpacked, run to the limit (temporarily lower `FREE_LIMIT`), buy in LS test mode,
   paste key, confirm PRO + removal continues + reload keeps PRO.
4. Chained PRs to `main` (strategy `stacked-to-main`, slices in the feature doc) — needs owner OK.
5. Chrome Web Store submission with the v1.3.0 zip. Lemon Squeezy may require a site with pricing,
   refund policy and terms before going live (Chrome Web Store URL used meanwhile).
6. v1.4: impeccable critique of the popup, then decide on a full redesign.

## Open decisions

- Limit-reached motion is an emphasis "punch" + brief dim (the card is always visible for free users),
  not a sheet rise — owner has not objected.
- Reinstall with Chrome sync off resets the free counter (no own backend) — accepted.

Last updated: 2026-12-26
