"use strict";

// T2: el tope gratuito de por vida (100 bajas) y su desbloqueo con una
// licencia activa. Usa una grilla chica y siembra lifetimeRemoved cerca del
// tope para no tener que hacer 100 bajas reales en cada test.
//
// Cubre:
// - una corrida bloqueada frena justo en FREE_LIMIT (sembrado en 98, saca 2).
// - STATUS expone limitReached + el mensaje localizado al llegar al tope.
// - START ya en el tope devuelve {ok:false, limitReached:true} sin clickear.
// - con license:{status:'active'} sembrada, la corrida sigue más allá del tope.
// - el contador de por vida sobrevive a dos START (no lo resetea resetRunState).
// - chrome.storage.onChanged activando una licencia a mitad de sesión
//   levanta el tope para el próximo START.
// - STATUS expone los campos nuevos (lifetimeRemoved, unlocked, limitReached,
//   freeLimit, remainingFree).

const test = require("node:test");
const assert = require("node:assert/strict");
const { loadTikTok, repostItems } = require("./helpers/tiktok-fixture");
const { flushMicrotasks } = require("./helpers/harness");

const FREE_LIMIT = 100;

const LIMIT_MSG_ES = `Alcanzaste el límite gratuito: ${FREE_LIMIT} videos eliminados. Desbloquea eliminaciones ilimitadas por $2.99.`;
const LIMIT_MSG_EN = `Free limit reached: ${FREE_LIMIT} videos removed. Unlock unlimited removals for $2.99.`;

const start = (h, extra = {}) => h.send({ action: "START", speed: "turbo", ...extra });
const runToEnd = (h, timeoutMs = 120000) => h.waitForRunEnd({ timeoutMs });

async function profile(t, options = {}) {
  const h = await loadTikTok({ items: repostItems(3), initialTab: "reposts", ...options });
  t.after(() => h.close());
  return h;
}

test("a locked run stops exactly at the free limit, removing only what's left", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 98 } });

  const res = await start(h);
  assert.deepEqual(res, { ok: true });

  const status = await runToEnd(h);
  // 3 reposts in the grid, but only 2 free removals left (98 -> 100).
  assert.equal(status.removed, 2);
  assert.equal(status.lifetimeRemoved, 100);
  assert.equal(status.limitReached, true);
  assert.equal(status.remainingFree, 0);
  assert.equal(status.unlocked, false);
  assert.equal(status.message, LIMIT_MSG_ES);

  // The gate never touched verification: the two removed items are really
  // gone on the fake server, and the third was never clicked.
  const remainingReposted = h.tiktok.server.repostedIds();
  assert.equal(remainingReposted.length, 1);
  assert.equal(h.tiktok.server.toggleClicks(), 2);
});

test("STATUS shows the localized limitReached message in English too", async (t) => {
  const h = await profile(t, { lang: "en", storage: { lang: "en", lifetimeRemoved: 99 } });

  await start(h, { lang: "en" });
  const status = await runToEnd(h);

  assert.equal(status.removed, 1);
  assert.equal(status.lifetimeRemoved, 100);
  assert.equal(status.limitReached, true);
  assert.equal(status.message, LIMIT_MSG_EN);
});

test("START at the limit returns {ok:false, limitReached:true} and clicks nothing", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 100 } });

  const res = await start(h);
  assert.deepEqual(res, { ok: false, limitReached: true });

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.running, false);
  assert.equal(status.limitReached, true);
  assert.equal(status.message, LIMIT_MSG_ES);

  // Nothing was opened or clicked: the run never started.
  assert.equal(h.tiktok.eventsOf("grid-click").length, 0);
  assert.equal(h.tiktok.server.toggleClicks(), 0);
});

test("an active license lets the run continue past the free limit", async (t) => {
  const h = await profile(t, {
    storage: { lifetimeRemoved: 99, license: { status: "active", key: "TEST-KEY", instanceId: "i1" } }
  });

  const res = await start(h);
  assert.deepEqual(res, { ok: true });

  const status = await runToEnd(h);
  // All 3 are removed: the license lifts the gate even though lifetime
  // crosses 100 mid-run.
  assert.equal(status.removed, 3);
  assert.equal(status.lifetimeRemoved, 102);
  assert.equal(status.limitReached, false);
  assert.equal(status.unlocked, true);
  assert.equal(status.remainingFree, 0);
  assert.equal(h.tiktok.server.repostedIds().length, 0);
});

test("the lifetime counter persists across two STARTs and is not reset by resetRunState", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 97 } });

  await start(h);
  let status = await runToEnd(h);
  assert.equal(status.removed, 3);
  assert.equal(status.lifetimeRemoved, 100);
  assert.equal(h.storage.lifetimeRemoved, 100);

  // Reload so the grid cache resets (same fake server, same storage) and
  // start a second time: the per-run counter goes back to 0 but the
  // lifetime counter must still read 100, already at the limit.
  const h2 = await h.reload({ items: repostItems(1) });
  const res2 = await start(h2);
  assert.deepEqual(res2, { ok: false, limitReached: true });

  const status2 = await h2.send({ action: "STATUS" });
  assert.equal(status2.removed, 0);
  assert.equal(status2.lifetimeRemoved, 100);
  assert.equal(status2.limitReached, true);
  h2.close();
});

test("chrome.storage.onChanged activating a license mid-session lifts the gate on next START", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 100 } });

  // Already at the limit: refused.
  const blocked = await start(h);
  assert.deepEqual(blocked, { ok: false, limitReached: true });

  // The popup activates a license while this page is still open: a direct
  // storage.local.set, exactly like the real popup would do, with no fetch
  // from this content script.
  await h.window.chrome.storage.local.set({ license: { status: "active", key: "TEST-KEY", instanceId: "i1" } });
  await flushMicrotasks();

  const unlocked = await start(h);
  assert.deepEqual(unlocked, { ok: true });

  const status = await runToEnd(h);
  assert.equal(status.removed, 3);
  assert.equal(status.unlocked, true);
  assert.equal(status.limitReached, false);
});

test("STATUS exposes lifetimeRemoved, unlocked, limitReached, freeLimit and remainingFree on a fresh page", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 40 } });

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 40);
  assert.equal(status.unlocked, false);
  assert.equal(status.limitReached, false);
  assert.equal(status.freeLimit, FREE_LIMIT);
  assert.equal(status.remainingFree, 60);
});

test("without license.js loaded, content.js degrades to locked with the FREE_LIMIT fallback instead of crashing", async (t) => {
  const h = await loadTikTok({
    items: repostItems(2),
    initialTab: "reposts",
    storage: { lifetimeRemoved: FREE_LIMIT },
    withLicense: false
  });
  t.after(() => h.close());

  assert.equal(h.window.RepostLicense, undefined);

  const res = await start(h);
  assert.deepEqual(res, { ok: false, limitReached: true });

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.freeLimit, FREE_LIMIT);
  assert.equal(status.limitReached, true);
  assert.equal(status.message, LIMIT_MSG_ES);
});

test("two back-to-back STARTs while the license state loads start a single loop", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 0 } });

  const [first, second] = await Promise.all([start(h), start(h)]);
  assert.deepEqual(first, { ok: true });
  assert.deepEqual(second, { ok: true });

  const status = await runToEnd(h);
  assert.equal(status.removed, 3);
  assert.equal(status.lifetimeRemoved, 3);
  // One loop means one verified click per repost, never a second toggle.
  assert.equal(h.tiktok.server.toggleClicks(), 3);
  assert.equal(h.tiktok.server.repostedIds().length, 0);
});

test("a STOP sent while START is still loading the license state cancels the run", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 0 } });

  const pendingStart = start(h);
  await h.send({ action: "STOP" });
  assert.deepEqual(await pendingStart, { ok: false });
  await flushMicrotasks();

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.running, false);
  assert.equal(h.tiktok.server.toggleClicks(), 0);
});

// T2b: mirror to chrome.storage.sync (max-merge of the lifetime counter,
// active-license-wins merge of the license), reinstall survival, and the
// monotonic guarantee on the counter from any storage event.

test("reinstall simulation: an empty local with sync already at the free limit refuses START", async (t) => {
  const h = await profile(t, { storage: {}, syncStorage: { lifetimeRemoved: 100 } });

  const res = await start(h);
  assert.deepEqual(res, { ok: false, limitReached: true });

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 100);
  assert.equal(status.limitReached, true);
  assert.equal(h.tiktok.server.toggleClicks(), 0);
});

test("reinstall simulation: an active license only in sync lets the run proceed and is copied to local", async (t) => {
  const license = { status: "active", key: "TEST-KEY", instanceId: "i1" };
  const h = await profile(t, { storage: {}, syncStorage: { license } });

  const res = await start(h);
  assert.deepEqual(res, { ok: true });

  const status = await runToEnd(h);
  assert.equal(status.removed, 3);
  assert.equal(status.unlocked, true);
  assert.equal(status.limitReached, false);
  // Merged in from sync, and written back to local so a later load doesn't
  // need sync again.
  assert.deepEqual(h.storage.license, license);
});

test("local 50 / sync 80: STATUS reports the merged (larger) lifetime count", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 50 }, syncStorage: { lifetimeRemoved: 80 } });

  const status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 80);
  assert.equal(status.remainingFree, 20);
});

test("the counter never decreases on a lower onChanged value, from either storage area", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 90 } });

  await h.window.chrome.storage.local.set({ lifetimeRemoved: 10 });
  await flushMicrotasks();
  let status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 90);

  await h.window.chrome.storage.sync.set({ lifetimeRemoved: 5 });
  await flushMicrotasks();
  status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 90);

  // A higher value from sync is still adopted (monotonic means "never down",
  // not "local only").
  await h.window.chrome.storage.sync.set({ lifetimeRemoved: 95 });
  await flushMicrotasks();
  status = await h.send({ action: "STATUS" });
  assert.equal(status.lifetimeRemoved, 95);
});

test("a throwing chrome.storage.sync still works with local only", async (t) => {
  const h = await loadTikTok({
    items: repostItems(3),
    initialTab: "reposts",
    storage: { lifetimeRemoved: 98 },
    syncUnavailable: true
  });
  t.after(() => h.close());

  const res = await start(h);
  assert.deepEqual(res, { ok: true });

  const status = await runToEnd(h);
  // Same as the plain free-limit test: 98 + 3 items in the grid, but only 2
  // free removals left, so the gate (not a crash from the throwing sync)
  // stops the run exactly at the limit.
  assert.equal(status.removed, 2);
  assert.equal(status.lifetimeRemoved, 100);
  assert.equal(status.limitReached, true);
  assert.equal(h.storage.lifetimeRemoved, 100);
});

test("after a run, chrome.storage.sync ends up holding the final lifetime value", async (t) => {
  const h = await profile(t, { storage: { lifetimeRemoved: 0 } });

  await start(h);
  const status = await runToEnd(h);
  assert.equal(status.removed, 3);
  assert.equal(status.lifetimeRemoved, 3);

  // The run-end flush writes synchronously, but advance the fake clock past
  // the 10s throttle window too so a future, less eager flush still passes.
  await h.advance(10000);
  await flushMicrotasks();

  assert.equal(h.syncStorage.lifetimeRemoved, 3);
});
