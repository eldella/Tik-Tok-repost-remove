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

// matchMedia falso: solo reducedMotion importa a popup.js (prefers-reduced-
// transparency no se ejercita en estos tests). jsdom no implementa
// matchMedia en absoluto (motionOn()/transparencyOn() lo atrapan y caen a
// "true" cuando falta), así que mockearlo es la única forma de ejercitar
// la rama de movimiento reducido acá.
function createFakeMatchMedia(reducedMotion) {
  return (query) => ({
    matches: reducedMotion && String(query).includes("prefers-reduced-motion"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {}
  });
}

function loadPopup({
  local = {},
  sync = {},
  hasSync = true,
  tabs = [],
  sendMessageImpl = null,
  fetchImpl = null,
  reducedMotion = false
} = {}) {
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
  window.matchMedia = createFakeMatchMedia(reducedMotion);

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

  // T3b: "Verificando clave…" aparece primero (ver startActivationLoader);
  // se espera la clase .error, no un texto no-vacío cualquiera, para no
  // pisar el resultado final con ese mensaje intermedio.
  await waitFor(() => el(p, "activateMsg").classList.contains("error"));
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

  await waitFor(() => el(p, "activateMsg").classList.contains("error"));
  assert.match(el(p, "activateMsg").textContent, /servidor de licencias/);
  assert.equal(el(p, "unlockCard").hidden, false);
});

test("START devolviendo limitReached resalta la tarjeta de desbloqueo, pero Iniciar sigue habilitado (es la CTA de compra)", async (t) => {
  const tab = { id: 7, url: "https://www.tiktok.com/@me" };
  let startCalls = 0;
  const p = loadPopup({
    tabs: [tab],
    sendMessageImpl: (message) => {
      if (message.action === "START") {
        startCalls++;
        return { ok: false, limitReached: true };
      }
      return { ok: true };
    }
  });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "100 gratis");

  el(p, "startBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "unlockCard").classList.contains("highlight"));
  // Bloqueado por el tope: nunca disabled (antes un botón disabled no
  // podía recibir un click real de un usuario, dejando la rama "abrir
  // checkout" del listener inalcanzable).
  assert.equal(el(p, "startBtn").disabled, false);
  assert.equal(startCalls, 1);

  // CHECKOUT_URL viene vacía en license.js tal cual se shipea hoy: un
  // segundo click, ya bloqueado, no intenta arrancar de nuevo — lleva el
  // foco a la tarjeta de desbloqueo en vez de abrir un checkout que
  // todavía no existe (ver focusUnlockCard en popup.js).
  el(p, "startBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));
  await waitFor(() => p.document.activeElement === el(p, "unlockCard"));
  assert.equal(startCalls, 1);
});

test('el tope alcanzado sin PRO atenúa brevemente el resto de la popup, pero no se queda pegado', async (t) => {
  const p = loadPopup({ local: { lifetimeRemoved: 100 } });
  t.after(() => p.close());

  await waitFor(() => el(p, "unlockCard").classList.contains("highlight"));
  // En el mismo tick que el highlight, dimSiblings(true) ya puso la clase
  // (ver pulseLimitReachedCard): si nunca se activó, este test no probaría
  // nada.
  assert.equal(p.document.querySelector(".wrap").classList.contains("dim-siblings"), true);

  await waitFor(() => !p.document.querySelector(".wrap").classList.contains("dim-siblings"), { timeoutMs: 1000 });
  assert.equal(p.document.querySelector(".wrap").classList.contains("dim-siblings"), false);
  const header = p.document.querySelector(".wrap > header");
  assert.equal(header.style.opacity, "");
});

test("activar durante el atenuado del tope no deja la popup atenuada para siempre", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ local: { lifetimeRemoved: 100 }, fetchImpl });
  t.after(() => p.close());

  await waitFor(() => el(p, "unlockCard").classList.contains("highlight"));
  assert.equal(p.document.querySelector(".wrap").classList.contains("dim-siblings"), true);

  // Activar en plena ventana de 340 ms del énfasis: la activación corre
  // resetMotion(), que cancela el timer que iba a quitar el atenuado.
  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => p.localData.license && p.localData.license.status === "active");
  await waitFor(() => !p.document.querySelector(".wrap").classList.contains("dim-siblings"), { timeoutMs: 1500 });
  assert.equal(p.document.querySelector(".wrap").classList.contains("dim-siblings"), false);
});

test('badge en el tope sin PRO muestra "Límite alcanzado" en vez de "0 gratis"', async (t) => {
  const p = loadPopup({ local: { lifetimeRemoved: 100 } });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "Límite alcanzado");
  assert.equal(el(p, "badgeTag").classList.contains("limit"), true);
  assert.equal(el(p, "badgeTag").classList.contains("pro"), false);

  const enBtn = p.document.querySelector('#langGroup button[data-lang="en"]');
  enBtn.dispatchEvent(new p.window.Event("click", { bubbles: true }));
  await waitFor(() => el(p, "badgeTag").textContent === "Limit reached");
});

test("la tarjeta de donación ya no incluye el selector de DolarApp", async (t) => {
  const p = loadPopup({
    local: { license: { key: "ABC", status: "active", instanceId: "i1", validatedAt: Date.now() } }
  });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "PRO");
  assert.equal(p.document.getElementById("dolarappTabs"), null);
  assert.equal(p.document.querySelector(".dolarapp"), null);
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

// ---------------------------------------------------------------------------
// T3b: coreografía del desbloqueo (hoja del tope, carga de activación,
// secuencia de "pagado", modo "a la espera" tras el checkout, movimiento
// reducido). Ver playPaidSequence/startActivationLoader/enterAwaitingMode
// en popup.js.
// ---------------------------------------------------------------------------

test("activar con éxito guarda en local y sync, termina en PRO con Iniciar habilitado y sin nada de la celebración colgado", async (t) => {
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
  await waitFor(() => el(p, "badgeTag").textContent === "PRO");
  await waitFor(() => el(p, "startBtn").disabled === false);
  assert.equal(el(p, "unlockCard").hidden, true);
  assert.equal(el(p, "donateCard").hidden, false);

  // playPaidConfirmation corre hasta ~1.75s después de activar (ver
  // popup.js): pasado ese tiempo no debe quedar el overlay, ninguna de sus
  // clases, ni el botón Iniciar vacío (idempotencia/limpieza, no solo el
  // resultado final).
  await waitFor(
    () =>
      !el(p, "payOverlay").classList.contains("show") &&
      !el(p, "payOverlay").classList.contains("check-drawn") &&
      !el(p, "payOverlay").classList.contains("text-shown") &&
      el(p, "startBtnLabel").textContent === "Iniciar limpieza" &&
      el(p, "startBtnLabel").style.opacity === "",
    { timeoutMs: 4000 }
  );
});

test("activar con éxito muestra la confirmación de pago con un check centrado, fuera del anillo rotado", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "payOverlay").classList.contains("show"));
  // El check vive en su propio SVG, nunca en el del anillo (que está
  // rotado -90deg para el progreso de limpieza — ahí quedaba desalineado).
  const checkPath = p.document.getElementById("payCheckPath");
  assert.ok(checkPath);
  assert.equal(el(p, "ring").contains(checkPath), false);

  await waitFor(() => el(p, "payOverlay").classList.contains("check-drawn"));
  await waitFor(() => el(p, "payOverlay").classList.contains("text-shown"));
  assert.equal(el(p, "payOverlayText").textContent, "¡Listo! Ya sos PRO");

  await waitFor(() => !el(p, "payOverlay").classList.contains("show"), { timeoutMs: 3000 });
  assert.equal(el(p, "badgeTag").textContent, "PRO");
  assert.equal(el(p, "startBtn").disabled, false);
  assert.equal(p.document.querySelector(".wrap").classList.contains("pay-active"), false);
});

test("Escape cierra la confirmación de pago antes de tiempo, sin dejar nada colgado", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "payOverlay").classList.contains("show"));

  p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

  await waitFor(() => !el(p, "payOverlay").classList.contains("show"));
  assert.equal(el(p, "payOverlay").classList.contains("check-drawn"), false);
  assert.equal(el(p, "payOverlay").classList.contains("text-shown"), false);
  assert.equal(el(p, "startBtnLabel").textContent, "Iniciar limpieza");
  assert.equal(p.document.activeElement, el(p, "startBtn"));
});

test("con prefers-reduced-motion la confirmación de pago salta el trazo del check y se cierra bastante más rápido", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ fetchImpl, reducedMotion: true });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "payOverlay").classList.contains("show"));
  // Sin la demora de 150ms + 380ms del trazo del check (ver
  // playPaidConfirmation: reduced ? 0 : ...), queda "dibujado" casi ya.
  await waitFor(() => el(p, "payOverlay").classList.contains("check-drawn"), { timeoutMs: 200 });
  // Y se cierra bastante antes que el ~1.75s del camino normal.
  await waitFor(() => !el(p, "payOverlay").classList.contains("show"), { timeoutMs: 1200 });
});

test("un error de activación sacude el input (.shake) y no deja .input-error", async (t) => {
  const fetchImpl = createFakeFetch({ activate: { activated: false, error: "invalid" } });
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "BAD-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "licenseKeyInput").classList.contains("shake"));
  assert.equal(el(p, "licenseKeyInput").classList.contains("input-error"), false);
  await waitFor(() => el(p, "licenseKeyInput").classList.contains("shake") === false);
});

test("con prefers-reduced-motion un error de activación marca .input-error y nunca .shake", async (t) => {
  const fetchImpl = createFakeFetch({ activate: { activated: false, error: "invalid" } });
  const p = loadPopup({ fetchImpl, reducedMotion: true });
  t.after(() => p.close());

  el(p, "licenseKeyInput").value = "BAD-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "licenseKeyInput").classList.contains("input-error"));
  assert.equal(el(p, "licenseKeyInput").classList.contains("shake"), false);
});

test('checkoutOpenedAt reciente abre el modo "a la espera": divulgación abierta, clave enfocada, título de espera', async (t) => {
  const p = loadPopup({ local: { checkoutOpenedAt: Date.now() - 60 * 1000 } });
  t.after(() => p.close());

  await waitFor(() => el(p, "activateDetails").open === true);
  assert.equal(p.document.activeElement, el(p, "licenseKeyInput"));
  assert.equal(el(p, "activateSummary").textContent, "¿Ya pagaste? Pegá tu clave");
});

test('checkoutOpenedAt vencido (más de 24h) no activa el modo "a la espera"', async (t) => {
  const stale = Date.now() - (24 * 60 * 60 * 1000 + 60 * 1000);
  const p = loadPopup({ local: { checkoutOpenedAt: stale } });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "100 gratis");
  assert.equal(el(p, "activateDetails").open, false);
});

test('checkoutOpenedAt reciente pero ya PRO no activa el modo "a la espera"', async (t) => {
  const p = loadPopup({
    local: {
      checkoutOpenedAt: Date.now() - 1000,
      license: { key: "ABC", status: "active", instanceId: "i1", validatedAt: Date.now() }
    }
  });
  t.after(() => p.close());

  await waitFor(() => el(p, "badgeTag").textContent === "PRO");
  assert.equal(el(p, "activateDetails").open, false);
});

test("activar con éxito borra checkoutOpenedAt", async (t) => {
  const fetchImpl = createFakeFetch({
    activate: { activated: true, meta: {}, instance: { id: "inst-1" } }
  });
  const p = loadPopup({ local: { checkoutOpenedAt: Date.now() - 1000 }, fetchImpl });
  t.after(() => p.close());

  await waitFor(() => el(p, "activateDetails").open === true);

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => p.localData.license && p.localData.license.status === "active");
  assert.equal(p.localData.checkoutOpenedAt, undefined);
});

test("activateMsg (aria-live) refleja \"Verificando clave…\" mientras la activación está en vuelo", async (t) => {
  let resolveActivate;
  const fetchImpl = async (url) => {
    if (!String(url).includes("/activate")) throw new Error("sin handler para este caso");
    return new Promise((resolve) => {
      resolveActivate = () =>
        resolve({ ok: true, status: 200, json: async () => ({ activated: true, meta: {}, instance: { id: "i1" } }) });
    });
  };
  const p = loadPopup({ fetchImpl });
  t.after(() => p.close());

  assert.equal(el(p, "activateMsg").getAttribute("aria-live"), "polite");

  el(p, "licenseKeyInput").value = "MY-KEY";
  el(p, "activateBtn").dispatchEvent(new p.window.Event("click", { bubbles: true }));

  await waitFor(() => el(p, "activateMsg").textContent === "Verificando clave…");
  resolveActivate();
  await waitFor(() => p.localData.license && p.localData.license.status === "active");
});
