# Project status

## Current stage

v1.2.0 is released on `main`. v1.3.0 (paid unlock) is approved as a plan; implementation is starting on
branch `feat/paid-unlock`.

## Active branch

`feat/paid-unlock`, branched from `fix/report-grid-items-without-tag` @ `812dab2` (fix(content): report grid
reposts that show no reposted tag instead of claiming none). `fix/report-grid-items-without-tag` is **not yet
merged to `main`**.

## Done

- v1.2.0 shipped: verified single-click removal, honest run accounting, Compartidos tab/grid detection,
  grid-reposts-without-tag reporting, jsdom test harness (`npm test`).
- Paid-unlock plan approved: Lemon Squeezy license keys, $2.99 one-time lifetime unlock, 100 free lifetime
  removals as the trial limit.
- Project-memory scaffolding: `docs/project/OVERVIEW.md`, `STATUS.md`, `ERRORS.md`, `CHAT_LOG.md`, root
  `CLAUDE.md`, and `.claude/settings.json` session-start / prompt-logging hooks.

## In progress

- Nothing yet implemented for v1.3.0 beyond the project-memory docs above.

## Next

- **Owner action (blocking):** create the Lemon Squeezy store/product and provide the checkout URL,
  `store_id`, and `product_id`.
- License module: call the Lemon Squeezy License API (`activate` on first unlock, `validate` on later checks),
  persist the license state locally.
- Lifetime counter + free-limit gate in `content.js`: track total lifetime removals (not per-run), block
  further removals once the free limit is hit unless unlocked.
- Popup paywall: show remaining free removals, unlock CTA, and unlocked state.
- Docs/privacy update: disclose the license check network call (Lemon Squeezy) in the privacy section.
- Store packaging: confirm the v1.3.0 zip still matches the "extension files only" rule in
  `docs/project/OVERVIEW.md`.

## Open decisions

- Free limit assumed at **100** lifetime removals — not yet confirmed by the owner, revisit before release.
- The existing donation card (PayPal/Ko-fi/DolarApp) is kept, but only shown to **PRO** (unlocked) users.
- The trial counter is **local-only** (`chrome.storage.local`): reinstalling the extension resets it. Accepted
  as a known limitation for v1.3.0, not a bug to fix now.

Last updated: 2026-10-25
