# Project status

## Current stage

v1.2.0 is released on `main`. **v1.3.0 (paid unlock) is implemented, visually verified and tested** on
branch `feat/paid-unlock` (141/141 tests, store zip builds with `npm run pack`). Not pushed, not released.
**Paused until the owner has the Lemon Squeezy payment gateway ready** (identity verification + product).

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
  - T3 popup paywall: "N gratis" / "Límite alcanzado" / PRO badge, unlock card, license activation,
    weekly revalidation.
  - T3b motion: limit emphasis, awaiting-payment mode, activation comet loader, reduced-motion paths.
  - T5 purchase UI fixes + DolarApp removed (PayPal + Ko-fi only). Paid moment is now Apple Pay–style:
    blurred grey backdrop, centered circle, self-drawing check, "¡Listo! Ya sos PRO".
  - T4 README pricing/activation, `PRIVACY.md`, locales, version 1.3.0, `npm run pack`.
- Dev tools: `dev/popup-preview.html` (all popup states), `dev/cdp-probe.mjs` (real-time motion check).

## In progress

- Nothing running. Waiting on the owner.

## Next (when the payment gateway is ready)

1. **Owner:** finish Lemon Squeezy identity verification; create product "Lifetime unlock" $2.99
   one-time, license keys on, activation limit **10**, no expiry; send checkout URL, `store_id`,
   `product_id` → fill `LS_STORE_ID`, `LS_PRODUCT_ID`, `CHECKOUT_URL` in `license.js`.
2. Owner sends a contact email → fill `TODO: contact email` in `PRIVACY.md`.
3. Manual test: load unpacked, run to the limit (temporarily lower `FREE_LIMIT`), buy in LS test mode,
   paste key, confirm PRO + removal continues + reload keeps PRO.
4. Push + chained PRs to `main` (strategy `stacked-to-main`, slices in the feature doc) — needs owner OK.
5. Chrome Web Store submission with the v1.3.0 zip. Lemon Squeezy may require a site with pricing,
   refund policy and terms before going live (Chrome Web Store URL used meanwhile).
6. v1.4: impeccable critique of the popup, then decide on a full redesign.

## Open decisions

- Limit-reached motion is an emphasis "punch" + brief dim (the card is always visible for free users),
  not a sheet rise — owner has not objected.
- Reinstall with Chrome sync off resets the free counter (no own backend) — accepted.

Last updated: 2026-10-25
