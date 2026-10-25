"use strict";

// T3: paywall de la popup (badge de gratis-restantes, tarjeta de
// desbloqueo, activación de licencia). Carga popup.html en jsdom y evalúa
// license.js y popup.js adentro con un chrome.* mínimo, al estilo de
// tests/helpers/harness.js pero para la popup (no para content.js), con un
// helper chico local en vez de estirar ese harness para un caso que no es
// el suyo.
//
// Cubre:
// - el badge muestra "100 gratis" / lo que quede según storage.
// - badge PRO con una licencia activa guardada.
// - activar una clave válida la guarda en local Y sync y esconde la
//   tarjeta de desbloqueo.
// - los errores "limit" y "network" de activar muestran su mensaje y la
//   tarjeta sigue ahí.
// - START devolviendo limitReached resalta la tarjeta y apaga Iniciar.
// - una licencia vencida que la revalidación revoca se escribe revocada en
//   local Y sync, y el badge vuelve a gratis-restantes.
// - CHECKOUT_URL vacía (como viene license.js hoy) deja el botón de compra
//   apagado.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const POPUP_HTML_PATH = path.join(ROOT, "popup.html");
const POPUP_JS_PATH = path.join(ROOT, "popup.js");
const LICENSE_JS_PATH = path.join(ROOT, "license.js");

const FREE_LIMIT = 100;
const REVALIDATE_MS = 7 * 24 * 60 * 60 * 1000;

// chrome.storage.local/.sync como promesa + callback, igual que el real
// (y que createStorageArea de tests/helpers/harness.js, pero sin
// onChanged/notify: la popup no lo escucha, y simplificar acá evita
// arrastrar ese contrato completo para un caso que no lo necesita).
function createStorageArea(initial = {}) {
  const data = { ...initial };
  const later = (fn) => Promise.resolve().then(fn);
  const pick = (keys) => {
    if (keys == null) return { ...data };
    if (typeof keys === "string") return keys in data ? { [keys]: data[keys] } : {};
    if (Array.isArray(keys)) {
      const out = {};
      for (const k of keys) if (k in data) out[k] = data[k];
      return out;
    }
    const out = {};
    for (const [k, fallback] of Object.entries(keys)) out[k] = k in data ? data[k] : fallback;
    return out;
  };
  const area = {
    get(keys, callback) {
      const result = pick(keys);
      if (typeof callback === "function") {
        later(() => callback(result));
        return undefined;
      }
      return Promise.resolve(result);
    },
    set(items, callback) {
      Object.assign(data, items);
      if (typeof callback === "function") {
        later(() => callback());
        return undefined;
      }
      return Promise.resolve();
    },
    remove(keys, callback) {
      for (const k of [].concat(keys)) delete data[k];
      if (typeof callback === "function") {
        later(() => callback());
        return undefined;
      }
      return Promise.resolve();
    }
  };
  return { area, data };
}

// Fetch falso: responde según si la URL pedida es /activate o /validate,
// mismo truco que license.test.js.
function createFakeFetch(handlers) {
  const calls = [];
  return async (url, init) => {
    calls.push({ url, init });
    const key = String(url).includes("/activate") ? "activate" : "validate";
    const handler = handlers[key];
    if (!handler) throw new Error(`createFakeFetch: sin handler para ${key}`);
    const body = typeof handler === "function" ? handler(calls.length) : handler;
    return { ok: true, status: 200, json: async () => body };
  };
}

function loadPopup({ local = {}, sync = {}, hasSync = true, tabs = [], sendMessageImpl = null, fetchImpl = null } = {}) {
  const html = fs.readFileSync(POPUP_HTML_PATH, "utf8");
  const dom = new JSDOM(html, {
    url: "chrome-extension://test-extension/popup.html",
    pretendToBeVisual: true,
    runScripts: "outside-only"
  });
  const { window } = dom;

  const localArea = createStorageArea(local);
  const syncArea = createStorageArea(sync);
  const tabsCreateCalls = [];
  const sentMessages = [];

  window.chrome = {
    storage: {
      local: localArea.area,
      sync: hasSync ? syncArea.area : undefined
    },
    tabs: {
      query: async () => tabs,
      create(opts) {
        tabsCreateCalls.push(opts);
      },
      async sendMessage(tabId, message) {
        sentMessages.push({ tabId, message });
        if (sendMessageImpl) return sendMessageImpl(message);
        return undefined;
      }
    },
    scripting: {
      executeScript: async () => {}
    },
    runtime: {}
  };
  if (fetchImpl) window.fetch = fetchImpl;

  const context = dom.getInternalVMContext();
  vm.runInContext(fs.readFileSync(LICENSE_JS_PATH, "utf8"), context, { filename: LICENSE_JS_PATH });
  vm.runInContext(fs.readFileSync(POPUP_JS_PATH, "utf8"), context, { filename: POPUP_JS_PATH });

  return {
    window,
    document: window.document,
    localData: localArea.data,
    syncData: syncArea.data,
    tabsCreateCalls,
    sentMessages,
    close() {
      window.close();
    }
  };
}

// Espera con tiempo real (no hay reloj falso acá: todo lo que tarda es
// microtasks/promesas encadenadas, nunca más de unos milisegundos).
async function waitFor(fn, { timeoutMs = 2000, stepMs = 5 } = {}) {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value) return value;
    if (Date.now() - start > timeoutMs) throw new Error("waitFor: tiempo agotado");
    await new Promise((resolve) => setTimeout(resolve, stepMs));
  }
}

function el(p, id) {
  return p.document.getElementById(id);
}

test("el badge muestra el resto de gratis desde storage (100 por defecto)", async (t) => {
  const p = loadPopup();
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "100 gratis");
  assert.equal(el(p, "unlockCard").hidden, false);
  assert.equal(el(p, "donateCard").hidden, true);
});

test("el badge muestra lo que queda según lifetimeRemoved en storage", async (t) => {
  const p = loadPopup({ local: { lifetimeRemoved: 37 } });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "63 gratis");
});

test("badge PRO con una licencia activa guardada", async (t) => {
  const p = loadPopup({
    local: { license: { key: "ABC", status: "active", instanceId: "i1", validatedAt: Date.now() } }
  });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "PRO");
  assert.equal(el(p, "badgeTag").classList.contains("pro"), true);
  assert.equal(el(p, "unlockCard").hidden, true);
  assert.equal(el(p, "donateCard").hidden, false);
});

test("activar una clave válida la guarda en local y sync, y esconde la tarjeta de desbloqueo", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "100 gratis");

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => p.localData.license && p.localData.license.status === "active");
  assert.equal(p.syncData.license && p.syncData.license.status, "active");
  assert.equal(el(p, "unlockCard").hidden, true);
  assert.equal(el(p, "donateCard").hidden, false);
  assert.match(el(p, "activateMsg").textContent, /listo|all set/i);
});

test("activar con una clave que llegó a su límite de dispositivos muestra ese error y no esconde la tarjeta", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: false, error: "activation limit reached" }
  });
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "activateMsg").textContent !== "");
  assert.match(el(p, "activateMsg").textContent, /límite de dispositivos/);
  assert.equal(el(p, "unlockCard").hidden, false);
  assert.equal(p.localData.license, undefined);
});

test("un error de red al activar muestra el mensaje de red y no esconde la tarjeta", async (t) => {
  const fetchImpl = async () => {
    throw new Error("network down");
  };
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "activateMsg").textContent !== "");
  assert.match(el(p, "activateMsg").textContent, /servidor de licencias/);
  assert.equal(el(p, "unlockCard").hidden, false);
});

test("START devolviendo limitReached resalta la tarjeta de desbloqueo y apaga Iniciar", async (t) => {
  const tab = { id: 7, url: "https://www.tiktok.com/@me" };
  const p = loadPopup({
    tabs: [tab],
    sendMessageImpl: (message) => (message.action === "START" ? { ok: false, limitReached: true } : { ok: true })
  });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "100 gratis");

  el(p, "startBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "unlockCard").classList.contains("highlight"));
  assert.equal(el(p, "startBtn").disabled, true);
});

test("una licencia vencida que la revalidación revoca se escribe revocada en local y sync, y el badge vuelve a gratis-restantes", async (t) => {
  const staleLicense = {
    key: "OLD-KEY",
    status: "active",
    instanceId: "inst-1",
    validatedAt: Date.now() - REVALIDATE_MS - 60000
  };
  const fetchImpl = createFakeFetch({
    validate: { valid: false, license_key: { status: "disabled" } }
  });
  const p = loadPopup({
    local: { license: staleLicense, lifetimeRemoved: 10 },
    fetchImpl
  });
  t.after(() => p.close());

  await waitFor(() => p.localData.license && p.localData.license.status === "revoked");
  assert.equal(p.syncData.license && p.syncData.license.status, "revoked");
  await waitFor(() => el(p, "badgeTag").textContent === "90 gratis");
  assert.equal(el(p, "badgeTag").classList.contains("pro"), false);
  assert.equal(el(p, "unlockCard").hidden, false);
  assert.equal(el(p, "donateCard").hidden, true);
});

test("CHECKOUT_URL vacía (como viene license.js hoy) deja el botón de compra apagado", async (t) => {
  const p = loadPopup();
  t.after(() => p.close());

  assert.equal(el(p, "buyBtn").disabled, true);
  assert.ok(el(p, "buyBtn").title.length > 0);
});

test("sin chrome.storage.sync (sin cuenta de Chrome) la popup no se cae y usa solo local", async (t) => {
  const p = loadPopup({ hasSync: false, local: { lifetimeRemoved: 5 } });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "95 gratis");
});
