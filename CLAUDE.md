# Project instructions

## Session start

Read, in order:

1. `docs/project/OVERVIEW.md`
2. `docs/project/STATUS.md`
3. Open (`status: open`) items in `docs/project/ERRORS.md`
4. The last 3 entries of `docs/project/CHAT_LOG.md`

Then state the current stage in one line before starting work.

## During the session

- When a new bug is found, log it in `docs/project/ERRORS.md` (see the "How to log" note at the top of that
  file) before or alongside fixing it.
- Follow the safety invariant in `docs/project/OVERVIEW.md`: click the repost control only when verified
  reposted; never click twice without re-reading state; count a removal only after a state read confirms
  not-reposted.
- Use Conventional Commits. Never add AI attribution or `Co-Authored-By` lines to commits.

## Session close (before saying "done")

1. Rewrite `docs/project/STATUS.md` to reflect the actual current stage, done/in-progress/next, and open
   decisions.
2. Prepend a new entry to `docs/project/CHAT_LOG.md` (newest entry first) summarizing what was asked,
   decided, done, the relevant commit(s), and the next step.
3. Update statuses in `docs/project/ERRORS.md` for anything fixed or newly found this session.

`docs/project/CHAT_LOG.raw.md` is an automatic, gitignored raw prompt log written by a hook — it is not
meant to be edited by hand and is not a substitute for the curated `CHAT_LOG.md` entry above.
