# Popup state preview (dev-only, not shipped)

A static, build-free way to look at the paywall motion (T3b: unlock sheet, activation
loader, the "paid" sequence, the "awaiting payment" mode) in a real browser, without
loading the extension into Chrome and manually driving it into each state.

## Generate it

```sh
node dev/make-preview.js
```

This reads the real `popup.html` (same CSS, same markup — nothing is copied or
rewritten by hand) and writes two generated files next to this README:

- `dev/popup-preview.html` — the shell: a state picker + a reduced-motion checkbox,
  with an `<iframe>` that points at the frame below.
- `dev/popup-preview-frame.html` — the actual popup markup, with a fake `chrome.*`
  (in-memory `storage.local`/`storage.sync`, no-op `tabs`/`scripting`) injected
  *before* `../license.js` and `../popup.js` load. Those two are loaded as the real
  project files, unmodified.

Re-run the command any time `popup.html` changes; both generated files are
regenerated from scratch (not hand-edited — don't edit them directly).

## Open it

Open `dev/popup-preview.html` directly in Chrome (`file://.../dev/popup-preview.html`,
or drag it into a tab). Pick a state from the left panel:

- **Gratis: 87 restantes** — default free-quota badge.
- **Tope alcanzado** — Start morphs into "Desbloquear — $2.99", the unlock card gets
  the punch/dim emphasis.
- **A la espera (volvió del checkout)** — simulates a recent `checkoutOpenedAt`: the
  disclosure opens by itself, the input is focused, the headline/breathing pulse show.
- **Activando (éxito, 1.2s)** — auto-fills a key and clicks Activate; a fake `fetch`
  resolves after 1.2s so you can watch the loader (pill travel, comet ring, status
  text) and then the full "paid" sequence (ring close → pop → check → ∞ → confetti →
  badge shine + sheet dissolve → border sweep).
- **Activando (error)** — same auto-click, but the fake `fetch` returns an invalid-key
  result: watch the shake + error message.
- **PRO** — a pre-seeded active license; opens straight to the PRO badge/donate card,
  confirming there's no stray celebration replay.

Each button reloads the `<iframe>` with a different `?state=` query string — this is
intentional: a popup opening is always a fresh JS context in the real extension, so
re-seeding storage and reloading is the faithful way to "jump" between states,
without needing cross-document `contentWindow` access (which `file://` pages can
block between two separate HTML documents).

The **prefers-reduced-motion** checkbox also reloads the iframe (with `&reduced=1`),
since `popup.js` only reads `matchMedia` live — toggling it is equivalent to changing
the OS setting and reopening the popup. For `prefers-reduced-transparency`, use
Chrome DevTools' Rendering tab → "Emulate CSS media feature prefers-reduced-transparency".

`tabs.create` calls (Buy now, donation links) are logged in the small panel on the
left instead of actually opening a tab.

## Verify motion in real time

`node dev/cdp-probe.mjs <state> [ms ...]` (e.g. `node dev/cdp-probe.mjs activating 900 2000 5000`)
opens the preview frame in headless Chrome over the DevTools protocol, and at each delay prints
the real DOM state (badge, Start label + opacity, dim class, overlay classes, card visibility,
running animations) and saves a screenshot to `$OUT` (default `<os tmp>/repost-cdp`). Use it
instead of `chrome --screenshot --virtual-time-budget`, which freezes animations mid-way and
shows false bugs. Requires Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`.

## Not shipped

This whole `dev/` directory is a development aid only. It is not part of the three
files + icons + `_locales` the Chrome Web Store zip is built from (see
`docs/project/OVERVIEW.md`'s packaging note) — T4 is where the actual zip-contents
check lives; this note is just so `dev/` isn't missed there.
