# Session chat log

Newest entry first. One entry per session that makes a decision or ships work; routine re-reads of these
docs don't need their own entry. `docs/project/CHAT_LOG.raw.md` is an automatic, gitignored raw prompt log
(every prompt timestamped, no summarization) — this file is the curated, human-readable counterpart.

## 2026-10-25 (later) — v1.3.0 paid unlock implemented

**Asked:** Implement the approved plan; owner set up Lemon Squeezy (store "Repost Remover", identity
verification pending). Owner required: used-videos counter never resets, reaching 100 means paying, PRO
always active once paid. Owner asked for Apple-style animations for "loading" and "paid" moments using
the design skills; asked whether to redesign the whole popup.

**Decisions:**
- Revoke PRO only when Lemon Squeezy reports the license `disabled` (refund/chargeback).
- Mirror counter and license to `chrome.storage.sync` so reinstall restores them when Chrome sync is on.
- Recommend Lemon Squeezy activation limit 10.
- PR strategy: chained PRs stacked to `main`.
- Ship v1.3.0 on the current design; full redesign deferred to v1.4 after a design critique.
- No new animation library: CSS + Web Animations API (no bundler, MV3 forbids remote code).

**Done:** T1–T4 + T2b + T3b (see `STATUS.md`). Parent reviews caught 3 bugs (see `ERRORS.md`).

**Commits:** `0a27945`, `9f5acba`, `1fa5b41`, `4e2949f`, `f7f14e2`, `07d6bd7`, `15cce65`, `2aadd8d`,
`99b57d0`, `aa70328`, `f0656dc`, `50c6176`, `8717b3c`.

**Next:** Owner sends Lemon Squeezy checkout URL / store_id / product_id; manual test in LS test mode;
push + chained PRs; Chrome Web Store submission.

## 2026-10-25 — Paid unlock plan + project-memory scaffolding

**Asked:** User asked to make the extension paid: $2.99 per 100 videos removed. Clarified to a one-time
payment that unlocks everything (not metered per-100). Stripe is not available to the owner, so Lemon Squeezy
license keys were chosen instead. Free trial: 100 lifetime removals (assumption, not yet confirmed by the
owner). User also asked for status/errors/overview/chat-history docs that Claude reads at session start and
rewrites at session close.

**Decisions:**
- Payment model: $2.99 one-time lifetime unlock via Lemon Squeezy License API (`activate`/`validate`), no own
  backend server.
- Free limit: 100 lifetime removals (assumption, open decision — see `STATUS.md`).
- Donation card stays, shown only to unlocked (PRO) users.
- Trial counter is local-only (`chrome.storage.local`); reinstall resets it — accepted limitation.

**Done:**
- `docs/project/OVERVIEW.md`, `STATUS.md`, `ERRORS.md`, `CHAT_LOG.md` created.
- Root `CLAUDE.md` created with session-start/during/session-close instructions.
- `.claude/settings.json` hooks added: `SessionStart` prints `STATUS.md` + head of `CHAT_LOG.md`;
  `UserPromptSubmit` appends each prompt to `docs/project/CHAT_LOG.raw.md`.
- `.gitignore` updated to exclude `docs/project/CHAT_LOG.raw.md`.

**Commits:** `docs: add project overview, status, errors and session log`

**Next:** Owner creates the Lemon Squeezy product (checkout URL, `store_id`, `product_id`). Then: license
module, lifetime counter + free-limit gate in `content.js`, popup paywall, docs/privacy update, store
packaging check.
