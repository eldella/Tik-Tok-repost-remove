# Error log

## How to log

When a bug is found during a session: add a new row (or entry) with date, symptom, cause, fix commit (or
"pending" if not fixed yet), and status (`open` / `fixed` / `wontfix`). Keep entries short; link to the
`odd/tasks/*.md` feature doc or commit for full detail instead of duplicating it here. Update status in
place when a previously-open item gets fixed — do not delete the row.

## Entries

| Date | Symptom | Cause | Fix commit | Status |
|------|---------|-------|------------|--------|
| 2026-09-26 | Counter increments but reposts remain on the page; alternatively counter stays at 0 and every item ends in the rescue queue. | `content.js` never read the repost control's real DOM state before/after clicking. Early code counted every click as removed; later code required a confirm-looking button that this UI never shows, so one-click removals read as failures. Failure paths re-clicked the same toggle, which could re-add an already-removed repost. | `ac5d650` (root-cause fix: state-gated single click, count only after a verified not-reposted read), with supporting work in `9d8c69d`, `6ccf912`, `f4b1faf`, `079cdd9`, `969400c`, `e651619` | fixed |
| 2026-09-27 | Extension could start on a profile that isn't the signed-in user's, or process the wrong grid. | Tab detection matched by text label only, which is unreliable; no data-e2e based check; no "own profile" guard. | `a9a1449` (detect the Compartidos tab via `data-e2e="repost-tab"` with `aria-selected` on the tab itself, use only the reposts grid) | fixed |
| 2026-10-25 | (pre-release) An HTTP 429 rate limit during weekly revalidation revoked a valid PRO license; activation reported 429 as "invalid key". | Revalidation treated any non-`valid:true` JSON as revocation. | `9f5acba` (429/5xx transient; later `f7f14e2`: revoke only on `disabled`) | fixed |
| 2026-10-25 | (pre-release) Two quick Start clicks could launch two removal loops; a Stop during START was ignored. | START became async (awaits license state) and nothing guarded the await window. | `4e2949f` (`startPending` guard + 2 regression tests, RED→GREEN observed) | fixed |
| 2026-10-25 | (pre-release) Purchase UI looked broken: popup stayed dimmed at the limit, CTAs looked disabled, doubled input border, stray dots, "0 gratis" badge; paid animation drew the check off-center, ∞ as a rotated "8", and left the Start button empty. | Dim undone by a timer that `resetMotion()` cancels; locked Start set `disabled`; preview set CHECKOUT_URL too late; focus outline stacked on the input border; background particles bled through cards; check/∞ drawn inside the ring's rotated SVG; label crossfade could end at opacity 0. | `02455c8`, `31e54e5` (paid moment redesigned: blurred grey backdrop + drawn check), `resetMotion()` now always undims (regression test RED→GREEN) | fixed |
| 2026-10-25 | (pre-release) Free-limit message in neutral Spanish while the popup uses voseo. | Inconsistent copy register. | `aa70328` | fixed |
| 2026-09-27 | A grid item with no repost tag visible was silently treated as "already gone", so a full grid could still show reposts while the end-of-run message claimed none were found. | `content.js` had no path to report a grid item whose Cinema row shows no repost tag at all (distinct from a verified removal) — it was folded into the "not reposted" case without being surfaced to the user. | `812dab2` | fixed |
| 2026-12-16 | Users reported 0 removals: every item either got skipped as "already gone" (TikTok no le muestra el tag) or cycled through the rescue queue forever ("No pude con este, va a la cola de repesca"), even though the items were still visibly reposted. Some also reported the Compartidos tab not opening at all, though that symptom was not reproduced. | Live DOM recon on the owner's own TikTok account confirmed TikTok restructured Cinema Mode: `[data-e2e="repost-tag"]`/`[data-e2e="repost-action-tag"]` still exist (same attribute names) but are no longer nested inside the per-item `[data-cinema-mode-snap-row]`; they now render once, directly in the cinema root's shared overlay, for the active item only. `readRepostTags()` queried them scoped to the row, so it never found them. | pending (fixed in the working tree, not yet committed — `readRepostTags` now looks them up scoped to the cinema root via a new `singleMatch` helper that treats more than one match as absent rather than guessing which belongs to the active item; PROBE and the jsdom fixture updated to match) | fixed |
| 2026-12-20 | (TikTok-side, unverified) On the owner's account, the Compartidos grid stops loading older reposts after some point when scrolling; some old reposts can't be reached, so the extension can't remove them. Blocks a requested "start from oldest / from a date" feature. | Unknown — not measured. Could be a fixed cap, throttling, or the repost list API returning `hasMore: false`. Not yet known whether it affects all users (asked the requesting user). | pending | open |
| 2026-12-26 | A user comment from about 2026-12-22 still reports every repost going to the rescue queue, 5 days after v1.2.1 was published (2026-12-17). | Unconfirmed. Either the user was still on an older version, or v1.2.1 does not cover their case. The user's version is unknown and the packaged v1.2.1 has no recorded end-to-end run. | pending | open |

## Related feature docs

- `odd/tasks/verified-repost-removal.md` — full incident analysis (36 raw findings → 21 consolidated → 11
  confirmed) behind the counter-vs-reality bug fixed across `9d8c69d`..`069d91b`, including the live-DOM
  recon that established the safety invariant in `docs/project/OVERVIEW.md`.
