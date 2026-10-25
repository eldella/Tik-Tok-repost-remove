# Project status

## Current stage

v1.2.0 is released on `main`. **v1.3.0 (paid unlock) is implemented and tested** on branch
`feat/paid-unlock` (134/134 tests, store zip builds with `npm run pack`). Not pushed, not released:
blocked on the owner's Lemon Squeezy IDs and a manual load-unpacked test.

## Active branch

`feat/paid-unlock`, branched from `fix/report-grid-items-without-tag` @ `812dab2`, which is **not yet
merged to `main`**. Nothing pushed.

## Done

- v1.2.0 shipped: verified single-click removal, honest run accounting, Compartidos tab/grid detection,
  grid-reposts-without-tag reporting, jsdom test harness (`npm test`).
- Project-memory scaffolding: `docs/project/*`, root `CLAUDE.md`, `.claude/settings.json` hooks.
- v1.3.0 paid unlock (feature doc `odd/tasks/paid-unlock.md`, local-only):
  - T1 `license.js`: Lemon Squeezy License API activate/validate, never throws, 429/5xx transient.
  - T2 lifetime counter + free-limit gate in `content.js` (100 free, never resets per run/reload).
  - T2b counter + license mirrored to `chrome.storage.sync` (max-merge); revoke only on `disabled`.
  - T3 popup paywall: "N gratis"/PRO badge, unlock card, license activation, weekly revalidation.
  - T3b Apple-style motion: limit emphasis, awaiting-payment mode, activation loader, paid sequence,
    reduced-motion/transparency paths; `dev/popup-preview.html` state preview.
  - T4 README pricing/activation, `PRIVACY.md`, locales, version 1.3.0, `npm run pack`.

## In progress

- Nothing running.

## Next

1. **Owner (blocking):** finish Lemon Squeezy identity verification; create product "Lifetime unlock"
   $2.99 one-time, license keys on, activation limit **10**, no expiry; send checkout URL, `store_id`,
   `product_id` → fill `LS_STORE_ID`, `LS_PRODUCT_ID`, `CHECKOUT_URL` in `license.js`.
2. Fill `TODO: contact email` in `PRIVACY.md`.
3. Manual test: load unpacked, run to the limit (temporarily lower `FREE_LIMIT`), buy in LS test mode,
   paste key, confirm PRO + removal continues + reload keeps PRO.
4. Push + chained PRs to `main` (strategy `stacked-to-main`, slices S0–S4 in the feature doc) — needs owner OK.
5. Chrome Web Store submission with the v1.3.0 zip; Lemon Squeezy may require a site with pricing,
   refund policy, and terms before going live (Chrome Web Store URL used meanwhile).
6. v1.4: run an impeccable critique of the popup, then decide on a full redesign.

## Open decisions

- Limit-reached motion: implemented as an emphasis "punch" + sibling dim (card is always visible for
  free users) instead of a sheet rise — owner to confirm.
- Reinstall with Chrome sync off resets the free counter (no own backend) — accepted.

Last updated: 2026-10-25
