# Session chat log

Newest entry first. One entry per session that makes a decision or ships work; routine re-reads of these
docs don't need their own entry. `docs/project/CHAT_LOG.raw.md` is an automatic, gitignored raw prompt log
(every prompt timestamped, no summarization) — this file is the curated, human-readable counterpart.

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
