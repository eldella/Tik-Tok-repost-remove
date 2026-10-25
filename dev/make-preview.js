"use strict";

// Genera dos archivos estáticos (sin bundler, sin dependencias) para mirar
// la coreografía del paywall (T3b) en un navegador real, sin tener que
// cargar la extensión en Chrome cada vez:
//   - dev/popup-preview.html        → la "carcasa": botones de estado +
//     un <iframe> que apunta al frame de abajo.
//   - dev/popup-preview-frame.html  → popup.html de verdad (mismo CSS,
//     mismo markup) con un chrome.* falso inyectado ANTES de license.js y
//     popup.js, que son los mismos archivos del proyecto (sin copiar ni
//     reescribir nada de ellos).
//
// Por qué dos archivos y no un <iframe srcdoc="...">: cada "estado" es en
// los hechos una apertura nueva de la popup (contexto de JS nuevo, storage
// ya seedeado) — eso es exactamente lo que hace recargar el <iframe> con
// un query string distinto (?state=...), sin necesitar acceso a
// contentWindow desde afuera (que file:// puede bloquear entre documentos
// — por eso ni se intenta: la carcasa solo cambia iframe.src).
//
// Uso: node dev/make-preview.js, después abrir dev/popup-preview.html en
// Chrome (ver dev/README.md).

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const POPUP_HTML_PATH = path.join(ROOT, "popup.html");
const OUT_SHELL = path.join(__dirname, "popup-preview.html");
const OUT_FRAME = path.join(__dirname, "popup-preview-frame.html");

const STATES = [
  { id: "free87", label: "Gratis: 87 restantes" },
  { id: "limitReached", label: "Tope alcanzado" },
  { id: "awaiting", label: "A la espera (volvió del checkout)" },
  { id: "activating", label: "Activando (éxito, 1.2s)" },
  { id: "activateError", label: "Activando (error)" },
  { id: "pro", label: "PRO" }
];

function buildFrameHtml(popupHtml) {
  // El <head><style>...</style></head> y el contenido de <body> (sin los
  // dos <script> originales, que van después del mock) se usan tal cual:
  // ni un selector ni una clase cambian para esta vista.
  const styleMatch = popupHtml.match(/<style>[\s\S]*?<\/style>/);
  const bodyMatch = popupHtml.match(/<body>([\s\S]*)<\/body>/);
  if (!styleMatch || !bodyMatch) {
    throw new Error("make-preview: no se pudo extraer <style>/<body> de popup.html");
  }
  const style = styleMatch[0];
  const bodyMarkup = bodyMatch[1].replace(/<script src="license\.js"><\/script>\s*/, "").replace(/<script src="popup\.js"><\/script>\s*/, "");

  const mockScript = `
  <script>
    (function () {
      var params = new URLSearchParams(location.search);
      var state = params.get("state") || "free87";
      var reduced = params.get("reduced") === "1";

      function makeArea(seed) {
        var data = Object.assign({}, seed);
        function pick(keys) {
          if (keys == null) return Object.assign({}, data);
          if (typeof keys === "string") {
            var single = {};
            if (keys in data) single[keys] = data[keys];
            return single;
          }
          if (Array.isArray(keys)) {
            var out = {};
            keys.forEach(function (k) { if (k in data) out[k] = data[k]; });
            return out;
          }
          var withDefaults = {};
          Object.keys(keys).forEach(function (k) { withDefaults[k] = k in data ? data[k] : keys[k]; });
          return withDefaults;
        }
        return {
          get: function (keys, cb) {
            var result = pick(keys);
            if (typeof cb === "function") { setTimeout(function () { cb(result); }, 0); return undefined; }
            return Promise.resolve(result);
          },
          set: function (items, cb) {
            Object.assign(data, items);
            if (typeof cb === "function") { setTimeout(cb, 0); return undefined; }
            return Promise.resolve();
          },
          remove: function (keys, cb) {
            [].concat(keys).forEach(function (k) { delete data[k]; });
            if (typeof cb === "function") { setTimeout(cb, 0); return undefined; }
            return Promise.resolve();
          }
        };
      }

      var seeds = {
        free87: { lifetimeRemoved: 13 },
        limitReached: { lifetimeRemoved: 100 },
        awaiting: { lifetimeRemoved: 100, checkoutOpenedAt: Date.now() - 60 * 1000 },
        activating: { lifetimeRemoved: 100 },
        activateError: { lifetimeRemoved: 100 },
        pro: { license: { key: "PREVIEW-PRO", status: "active", instanceId: "preview", validatedAt: Date.now() } }
      };
      var seed = seeds[state] || seeds.free87;

      window.chrome = {
        storage: { local: makeArea(seed), sync: makeArea({}) },
        tabs: {
          query: function () { return Promise.resolve([]); },
          create: function (opts) { logEvent("tabs.create → " + (opts && opts.url)); },
          sendMessage: function () { return Promise.resolve(undefined); }
        },
        scripting: { executeScript: function () { return Promise.resolve(); } },
        runtime: {}
      };

      window.matchMedia = function (query) {
        return {
          matches: reduced && String(query).indexOf("prefers-reduced-motion") !== -1,
          media: query,
          addEventListener: function () {},
          removeEventListener: function () {},
          addListener: function () {},
          removeListener: function () {}
        };
      };

      function logEvent(msg) {
        if (window.parent && window.parent !== window && typeof window.parent.__previewLog === "function") {
          window.parent.__previewLog(msg);
        } else if (window.console) {
          console.log("[preview]", msg);
        }
      }
      window.__previewLogEvent = logEvent;

      // Estados "en vivo": fetch falso con una demora real, para ver la
      // coreografía de carga (cometa, texto "Verificando/Activando…") y no
      // solo el resultado final.
      if (state === "activating" || state === "activateError") {
        window.fetch = function (url) {
          var isActivate = String(url).indexOf("/activate") !== -1;
          return new Promise(function (resolve, reject) {
            setTimeout(function () {
              if (state === "activateError") {
                resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ activated: false, error: "invalid" }); } });
                return;
              }
              if (isActivate) {
                resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ activated: true, meta: {}, instance: { id: "preview-instance" } }); } });
              } else {
                resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ valid: true, license_key: { status: "active" } }); } });
              }
            }, 1200);
          });
        };
        window.addEventListener("load", function () {
          setTimeout(function () {
            var input = document.getElementById("licenseKeyInput");
            var btn = document.getElementById("activateBtn");
            if (input) input.value = "PREVIEW-XXXX-XXXX-XXXX";
            if (btn) btn.click();
          }, 300);
        });
      }
    })();
  </script>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>popup preview frame</title>
${style}
</head>
<body>
${mockScript}
${bodyMarkup}
<script src="../license.js"></script>
<script>
  // CHECKOUT_URL viene vacío en license.js (todavía no hay IDs reales de
  // Lemon Squeezy); para que esta vista de desarrollo muestre el botón de
  // compra como se va a ver una vez configurado, se lo pisa acá: después
  // de license.js (RepostLicense ya existe) y ANTES de popup.js, que lee
  // License.CHECKOUT_URL recién al cargar (renderBuyButtonAvailability()
  // corre de forma síncrona apenas carga popup.js, no espera a
  // DOMContentLoaded) — pisarlo después de eso, como hacía esta vista
  // antes, llegaba tarde y el botón quedaba deshabilitado igual.
  if (window.RepostLicense) {
    window.RepostLicense.CHECKOUT_URL = "https://example.lemonsqueezy.com/checkout/preview";
  }
</script>
<script src="../popup.js"></script>
</body>
</html>
`;
}

function buildShellHtml() {
  const buttons = STATES.map(
    (s) => `      <button type="button" data-state="${s.id}">${s.label}</button>`
  ).join("\n");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Preview — TikTok Repost Remover popup</title>
<style>
  body { font-family: system-ui, sans-serif; background: #111; color: #eee; margin: 0; display: flex; }
  #panel { width: 220px; padding: 14px; box-sizing: border-box; border-right: 1px solid #333; flex-shrink: 0; }
  #panel h1 { font-size: 13px; margin: 0 0 10px; }
  #panel button { display: block; width: 100%; margin-bottom: 6px; padding: 7px 8px; font-size: 11px; text-align: left; background: #1d1d26; color: #eee; border: 1px solid #333; border-radius: 6px; cursor: pointer; }
  #panel button:hover { background: #26263a; }
  #panel button.active { border-color: #25f4ee; color: #25f4ee; }
  #panel label { display: flex; gap: 6px; align-items: center; font-size: 11px; margin-top: 12px; }
  #stage { flex: 1; display: flex; align-items: flex-start; justify-content: center; padding: 24px; }
  #popupFrame { width: 350px; height: 600px; border: 1px solid #333; border-radius: 10px; background: #0a0a10; }
  #log { margin-top: 12px; font-size: 10px; color: #8d92a8; max-height: 160px; overflow: auto; white-space: pre-wrap; }
</style>
</head>
<body>
  <div id="panel">
    <h1>Estados del popup</h1>
${buttons}
    <label><input type="checkbox" id="reducedToggle"> prefers-reduced-motion</label>
    <div id="log"></div>
  </div>
  <div id="stage">
    <iframe id="popupFrame" src="popup-preview-frame.html?state=free87"></iframe>
  </div>
  <script>
    var frame = document.getElementById("popupFrame");
    var reducedToggle = document.getElementById("reducedToggle");
    var logEl = document.getElementById("log");
    var currentState = "free87";

    function render() {
      frame.src = "popup-preview-frame.html?state=" + currentState + "&reduced=" + (reducedToggle.checked ? "1" : "0");
      document.querySelectorAll("#panel button[data-state]").forEach(function (b) {
        b.classList.toggle("active", b.dataset.state === currentState);
      });
    }

    document.querySelectorAll("#panel button[data-state]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentState = btn.dataset.state;
        render();
      });
    });
    reducedToggle.addEventListener("change", render);

    // El frame llama a esto (mismo documento padre, mismo origen file://
    // para esta relación específica) para loguear tabs.create/etc. sin
    // navegar de verdad.
    window.__previewLog = function (msg) {
      logEl.textContent += msg + "\\n";
      logEl.scrollTop = logEl.scrollHeight;
    };

    render();
  </script>
</body>
</html>
`;
}

const popupHtml = fs.readFileSync(POPUP_HTML_PATH, "utf8");
fs.writeFileSync(OUT_FRAME, buildFrameHtml(popupHtml), "utf8");
fs.writeFileSync(OUT_SHELL, buildShellHtml(), "utf8");
console.log("Generado:");
console.log(" -", path.relative(ROOT, OUT_SHELL));
console.log(" -", path.relative(ROOT, OUT_FRAME));
