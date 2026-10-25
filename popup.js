const DONATION_URL = "https://www.paypal.com/paypalme/aledellabianca";
const KOFI_URL = "https://ko-fi.com/eldella";
const REVIEW_URL =
  "https://chromewebstore.google.com/detail/tik-tok-repost-remove/pklefombbanocnjepciiekdplmogdlic/reviews";

// El pedido de reseña solo aparece con una pasada terminada y un piso de
// reposts borrados: sin resultado a la vista, pedir estrellas es ruido.
const RATE_MIN_REMOVED = 5;
const RATE_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

// DolarApp no usa el mismo alias para USD/EUR que para ARS, por eso el
// popup deja elegir moneda. Sin emoji de bandera: en Windows los
// regional-indicator caen a texto plano ("AR", "US") en vez de mostrar
// la bandera, y el segmented control de arriba ya deja clara la moneda.
const DOLARAPP_ACCOUNTS = {
  ars: { fields: [["dolarappAlias", "eldella123.dolarapp"]] },
  usd: {
    fields: [
      ["dolarappRouting", "101019644"],
      ["dolarappAccount", "214709039349"]
    ]
  },
  eur: { fields: [["dolarappIban", "LU15 4080 0000 4791 0971"]] }
};

// appTitle es la marca y va igual en los dos idiomas. El nombre largo y
// traducido de la Chrome Web Store vive en _locales/*/messages.json (appName).
const UI = {
  es: {
    appTitle: "TikTok Repost Remover",
    subtitle: "Modo cadena con reintentos automáticos y repesca de fallidos.",
    statusIdle: "Inactivo",
    statusRunning: "Limpiando…",
    statusDone: "Completado ✔",
    statusDonePending: "Terminado con pendientes",
    statusFailed: "Sin eliminar: revisá a mano",
    statusNoConn: "Sin conexión",
    hintIdle: 'Abrí tu perfil en tiktok.com, pestaña "Republicaciones", y tocá Iniciar.',
    hintRunning: "Procesando en cadena, no cierres la pestaña.",
    hintNoConn: 'Abrí tu perfil en tiktok.com (pestaña "Republicaciones") y recargá la página.',
    hintOpenProfile: "Primero abrí tu perfil en tiktok.com.",
    pendingLabel: "En repesca:",
    pendingLabelDone: "No eliminados:",
    rescuedLabel: "Rescatados:",
    speedSafe: "Seguro",
    speedFast: "Rápido",
    speedTurbo: "Turbo",
    startBtn: "Iniciar limpieza",
    stopBtn: "Detener",
    // Ya es PRO: el agradecimiento es por haber pagado, no una promesa de
    // "siempre gratis" (eso ya no es cierto para quien ve esta tarjeta).
    donateText: "Gracias por sumarte a PRO 💛 Tu apoyo ayuda a mantener la extensión viva.<br>Si querés ayudar un poco más, invitame un cafecito ☕<br><span style=\"font-size:9.5px;opacity:0.75\">DolarApp acepta USD y EUR desde cualquier país 🌎</span>",
    donateBtn: "Donar por PayPal",
    kofiBtn: "Ko-fi",
    dolarappAlias: "Alias",
    dolarappRouting: "ABA/Routing",
    dolarappAccount: "Cuenta",
    dolarappIban: "IBAN",
    thanksMsg: "¡Gracias por usar nuestra extensión! 💛 Si querés ayudarnos a mantenerla gratis, abajo podés donarnos 👇",
    rateTitle: "¿Te sirvió la extensión?",
    rateBody: "Acabás de limpiar <b>{n}</b> reposts. Una valoración en la Chrome Web Store ayuda a que otros la encuentren.",
    rateNowBtn: "Valorar en la Chrome Web Store",
    rateLaterBtn: "Ahora no",
    footer: "Usalo con tu propia cuenta · Turbo aumenta el riesgo de límite temporal de TikTok",
    // ---------- Paywall: badge, tarjeta de desbloqueo, activación ----------
    tagPro: "PRO",
    badgeFree: "{n} gratis",
    unlockTitle: "Desbloqueá ilimitado",
    unlockDesc: "$2.99, pago único. Eliminaciones ilimitadas para siempre.",
    buyBtn: "Comprar ahora",
    buyBtnUnavailable: "Todavía no configuramos el pago. Volvé a intentarlo más adelante.",
    haveKey: "¿Ya pagaste? Ingresá tu clave de licencia",
    // Variante de haveKey cuando se vuelve del checkout sin haber activado
    // aún (ver enterAwaitingMode): más directa, ya sabe que fue a pagar.
    awaitingHeadline: "¿Ya pagaste? Pegá tu clave",
    licenseKeyLabel: "Clave de licencia",
    licenseKeyPlaceholder: "XXXX-XXXX-XXXX-XXXX-XXXX",
    activateBtn: "Activar",
    activateBtnLoading: "Activando…",
    // Texto del anillo mientras se activa (ver runActivationLoader).
    activatingVerifying: "Verificando clave…",
    activatingNow: "Activando…",
    activatingSlow: "Esto está tardando más de lo normal…",
    activateSuccess: "¡Listo! Ya tenés acceso ilimitado.",
    errEmpty: "Ingresá una clave de licencia.",
    errNetwork: "No pudimos conectar con el servidor de licencias. Revisá tu conexión e intentá de nuevo.",
    errInvalid: "Esa clave no es válida.",
    errLimit: "Esa clave llegó a su límite de dispositivos.",
    errWrongProduct: "Esa clave no corresponde a este producto.",
    // Botón Iniciar cuando el tope gratuito ya se alcanzó (ver
    // updateStartButtonLabel): en vez de arrancar, abre la compra.
    startUnlockLabel: "Desbloquear — $2.99"
  },
  en: {
    appTitle: "TikTok Repost Remover",
    subtitle: "Chain mode with automatic retries and rescue passes for failed items.",
    statusIdle: "Idle",
    statusRunning: "Cleaning…",
    statusDone: "Completed ✔",
    statusDonePending: "Finished with pending",
    // Corto a propósito: "Nothing removed: check manually" partía la línea de
    // estado en dos en el popup de 350px y empujaba todo el panel hacia abajo.
    statusFailed: "None removed: check them",
    statusNoConn: "Not connected",
    hintIdle: 'Open your profile on tiktok.com, go to the "Reposts" tab, and hit Start.',
    hintRunning: "Processing in chain mode, don't close the tab.",
    hintNoConn: 'Open your profile on tiktok.com ("Reposts" tab) and reload the page.',
    hintOpenProfile: "First open your profile on tiktok.com.",
    pendingLabel: "In rescue queue:",
    pendingLabelDone: "Not removed:",
    rescuedLabel: "Rescued:",
    speedSafe: "Safe",
    speedFast: "Fast",
    speedTurbo: "Turbo",
    startBtn: "Start cleaning",
    stopBtn: "Stop",
    // Already PRO: this thanks the purchase, not a "free forever" claim
    // (that's no longer true for whoever sees this card).
    donateText: "Thanks for going PRO 💛 Your support helps keep the extension alive.<br>If you'd like to help a bit more, buy me a coffee ☕<br><span style=\"font-size:9.5px;opacity:0.75\">DolarApp accepts USD and EUR from any country 🌎</span>",
    donateBtn: "Donate via PayPal",
    kofiBtn: "Ko-fi",
    dolarappAlias: "Alias",
    dolarappRouting: "ABA/Routing",
    dolarappAccount: "Account",
    dolarappIban: "IBAN",
    thanksMsg: "Thanks for using our extension! 💛 If you'd like to help us keep it free, you can donate below 👇",
    rateTitle: "Did the extension help?",
    rateBody: "You just cleaned <b>{n}</b> reposts. A review on the Chrome Web Store helps other people find it.",
    rateNowBtn: "Rate on the Chrome Web Store",
    rateLaterBtn: "Not now",
    footer: "Use it with your own account · Turbo increases the risk of a temporary TikTok limit",
    // ---------- Paywall: badge, unlock card, activation ----------
    tagPro: "PRO",
    badgeFree: "{n} free left",
    unlockTitle: "Unlock unlimited",
    unlockDesc: "$2.99 one-time payment. Unlimited removals forever.",
    buyBtn: "Buy now",
    buyBtnUnavailable: "Checkout isn't set up yet. Try again later.",
    haveKey: "Already paid? Enter your license key",
    awaitingHeadline: "Already paid? Paste your key",
    licenseKeyLabel: "License key",
    licenseKeyPlaceholder: "XXXX-XXXX-XXXX-XXXX-XXXX",
    activateBtn: "Activate",
    activateBtnLoading: "Activating…",
    activatingVerifying: "Verifying key…",
    activatingNow: "Activating…",
    activatingSlow: "This is taking longer than usual…",
    activateSuccess: "You're all set! Unlimited access is unlocked.",
    errEmpty: "Enter a license key.",
    errNetwork: "Couldn't reach the license server. Check your connection and try again.",
    errInvalid: "That key isn't valid.",
    errLimit: "This key reached its device limit.",
    errWrongProduct: "That key doesn't match this product.",
    startUnlockLabel: "Unlock — $2.99"
  }
};

let currentLang = "es";
const ui = (key) => (UI[currentLang] || UI.es)[key];

const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const donateBtn = document.getElementById("donateBtn");
const kofiBtn = document.getElementById("kofiBtn");
const donateText = document.getElementById("donateText");
const statusText = document.getElementById("statusText");
const removedCount = document.getElementById("removedCount");
const pendingCount = document.getElementById("pendingCount");
// Se toma una sola vez al cargar: renderStatus le cambia la clave data-i18n,
// así que después ya no respondería a este selector.
const pendingLabel = document.querySelector('[data-i18n="pendingLabel"]');
const rescuedCount = document.getElementById("rescuedCount");
const hintText = document.getElementById("hintText");
const dot = document.getElementById("dot");
const ring = document.getElementById("ring");
const statusLine = document.getElementById("statusLine");
const speedGroup = document.getElementById("speedGroup");
const langGroup = document.getElementById("langGroup");
const appTitle = document.getElementById("appTitle");
const dolarappTabs = document.getElementById("dolarappTabs");
const dolarappSlider = document.getElementById("dolarappSlider");
const dolarappChip = document.getElementById("dolarappChip");

// ---------------------------------------------------------------------------
// Paywall: licencia, badge de gratis-restantes, tarjeta de desbloqueo.
// ---------------------------------------------------------------------------
// license.js se carga como <script> antes que este archivo (ver popup.html);
// si por lo que sea no estuviera, el popup sigue funcionando pero sin
// contador ni activación (badge en blanco, tarjeta de compra sin efecto).
const License = (typeof RepostLicense !== "undefined" && RepostLicense) || null;

// ---------------------------------------------------------------------------
// Motion: coreografía del desbloqueo (T3b). Nada de esto decide estado de
// pago — solo lo representa. Todo pasa por Web Animations API (nunca CSS
// @keyframes para esto: así una secuencia nueva siempre puede cancelar a la
// anterior sin pelear por prioridad en la cascada) salvo donde se anota lo
// contrario. Cada función chequea motionOn()/transparencyOn() en el
// instante en que corre, no una vez al cargar, porque el usuario puede
// cambiar la preferencia del sistema mientras la popup sigue abierta.
// ---------------------------------------------------------------------------
const EASE_APPLE = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const RING_CIRCUMFERENCE = 219;

function motionOn() {
  try {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return true;
  }
}

function transparencyOn() {
  try {
    return !window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
  } catch (e) {
    return true;
  }
}

// Cualquier Animation de Web Animations API que una secuencia deje viva se
// guarda acá para poder cancelarla si otra secuencia arranca encima
// (reabrir la popup no hace falta: cada apertura es un contexto de JS
// nuevo, así que lo único que puede solaparse es dos corridas en la MISMA
// ventana — doble activación, por ejemplo).
let activeMotionAnimations = [];
function trackAnimation(anim) {
  if (anim) activeMotionAnimations.push(anim);
  return anim;
}
function cancelTrackedAnimations() {
  activeMotionAnimations.forEach((a) => {
    try {
      a.cancel();
    } catch (e) {}
  });
  activeMotionAnimations = [];
}

// Timers de una secuencia en curso (setTimeout de las fases de
// playPaidSequence/runActivationLoader), para poder cortarla a mitad de
// camino sin que una fase vieja siga disparando sobre el estado nuevo.
let pendingMotionTimers = [];
function scheduleMotion(fn, delay) {
  const id = setTimeout(fn, delay);
  pendingMotionTimers.push(id);
  return id;
}
function clearPendingMotionTimers() {
  pendingMotionTimers.forEach((id) => clearTimeout(id));
  pendingMotionTimers = [];
}

// Punto único por el que cualquier secuencia nueva (loader de activación,
// secuencia de pago, incluso un cierre de tarjeta) empieza: corta lo que
// estuviera animando antes. Así una doble activación o un cierre/apertura
// rápido de la popup nunca deja clases pegadas ni nodos de confeti vivos.
function resetMotion() {
  clearPendingMotionTimers();
  cancelTrackedAnimations();
}

// Animate() seguro: en jsdom (tests) o cualquier runtime sin Web Animations
// API, el gesto decorativo simplemente no corre — el estado real (texto,
// hidden, clases) nunca depende de esto, se aplica aparte, siempre.
function waapi(el, keyframes, options) {
  if (!el || typeof el.animate !== "function") return null;
  try {
    return el.animate(keyframes, options);
  } catch (e) {
    return null;
  }
}

// ---------- Botón Iniciar: crossfade con "Desbloquear — $2.99" ----------
let startLabelLocked = false;
// La primera vez solo pinta (sin crossfade), aunque la popup abra ya al
// tope: el gesto es para una transición en vivo, no para el estado con el
// que arrancó la ventana.
let startLabelInitialized = false;

function morphStartButtonLabel(text) {
  if (!startBtnLabel) {
    return;
  }
  const reduced = !motionOn();
  const outFrames = reduced
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.94)" }];
  const inFrames = reduced
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "scale(1)" }];
  const apply = () => {
    startBtnLabel.textContent = text;
    waapi(startBtnLabel, inFrames, { duration: reduced ? 100 : 150, easing: EASE_APPLE, fill: "forwards" });
  };
  const outAnim = waapi(startBtnLabel, outFrames, { duration: reduced ? 90 : 130, easing: EASE_APPLE, fill: "forwards" });
  if (outAnim) {
    trackAnimation(outAnim);
    outAnim.finished.then(apply).catch(apply);
  } else {
    apply();
  }
}

// Único punto que decide qué dice el botón Iniciar; applyStartLock() lo
// llama en cada recálculo (poll, START, cambio de idioma, activación).
function updateStartButtonLabel() {
  const shouldLock = paywallLimitReached && !paywallUnlocked;
  const text = shouldLock ? ui("startUnlockLabel") : ui("startBtn");
  if (!startLabelInitialized || shouldLock === startLabelLocked) {
    startLabelInitialized = true;
    startLabelLocked = shouldLock;
    if (startBtnLabel) startBtnLabel.textContent = text;
    return;
  }
  startLabelLocked = shouldLock;
  morphStartButtonLabel(text);
}

// ---------- Tarjeta de desbloqueo: aparece/desaparece como una hoja ----------
// unlockCardShown no es unlockCard.hidden: es el último estado que esta
// coreografía ya sabe que pintó, para no volver a animar un renderBadge()
// que repite el mismo estado (el sondeo llama a esto cada 800ms). Se
// inicializa más abajo, junto con el resto del estado del paywall (hace
// falta que unlockCard ya exista).
let unlockCardShown;
// Se pone en true justo después de la primera lectura real de storage en
// initPaywall(). Antes de eso, cualquier diferencia contra el valor por
// defecto del markup es el asentamiento inicial, no una transición en
// vivo: se pinta directo, sin la animación de hoja (si no, un usuario PRO
// vería un "dissolve" cada vez que abre la popup, solo por ir de lo que
// trae el HTML a lo que dice su storage real).
let paywallStateSettled = false;

function syncUnlockCardVisibility(shouldShow) {
  if (shouldShow === unlockCardShown) return;
  unlockCardShown = shouldShow;
  if (!paywallStateSettled) {
    unlockCard.hidden = !shouldShow;
    donateCard.hidden = shouldShow;
    unlockCard.classList.remove("highlight");
    return;
  }
  if (shouldShow) {
    playUnlockSheetEnter();
  } else {
    playUnlockSheetExit();
  }
}

function playUnlockSheetEnter() {
  donateCard.hidden = true;
  unlockCard.hidden = false;
  unlockCard.classList.remove("highlight");
  const reduced = !motionOn();
  const keyframes = reduced
    ? [{ opacity: 0 }, { opacity: 1 }]
    : transparencyOn()
      ? [
          { opacity: 0, transform: "translateY(22px) scale(0.97)", filter: "blur(6px)" },
          { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0)" }
        ]
      : [
          { opacity: 0, transform: "translateY(22px) scale(0.97)" },
          { opacity: 1, transform: "translateY(0) scale(1)" }
        ];
  trackAnimation(waapi(unlockCard, keyframes, { duration: reduced ? 160 : 350, easing: EASE_APPLE }));
}

function playUnlockSheetExit() {
  const finalize = () => {
    unlockCard.hidden = true;
    unlockCard.classList.remove("highlight");
    donateCard.hidden = false;
    unlockCard.style.opacity = "";
    unlockCard.style.transform = "";
    unlockCard.style.filter = "";
  };
  const reduced = !motionOn();
  const keyframes = reduced
    ? [{ opacity: 1 }, { opacity: 0 }]
    : transparencyOn()
      ? [
          { opacity: 1, transform: "scale(1)", filter: "blur(0)" },
          { opacity: 0, transform: "scale(0.96)", filter: "blur(6px)" }
        ]
      : [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.96)" }];
  const anim = waapi(unlockCard, keyframes, { duration: reduced ? 160 : 300, easing: EASE_APPLE, fill: "forwards" });
  if (!anim) {
    finalize();
    return;
  }
  trackAnimation(anim);
  anim.finished.then(finalize).catch(finalize);
}

// Resto de la popup atenuado brevemente detrás de la tarjeta, nunca la
// tarjeta misma. Solo opacidad: válido tal cual bajo movimiento reducido.
const DIM_SIBLINGS_SELECTOR = ".wrap > *:not(.unlock):not(#borderSweep)";
function dimSiblings(dim) {
  document.querySelectorAll(DIM_SIBLINGS_SELECTOR).forEach((el) => {
    trackAnimation(
      waapi(
        el,
        dim ? [{ opacity: 1 }, { opacity: 0.55 }] : [{ opacity: 0.55 }, { opacity: 1 }],
        { duration: 320, easing: EASE_APPLE, fill: "forwards" }
      )
    );
  });
}

function punchUnlockCard() {
  if (!motionOn()) return;
  waapi(
    unlockCard,
    [
      { transform: "translateY(0)", opacity: 1 },
      { transform: "translateY(6px)", opacity: 0.85 },
      { transform: "translateY(0)", opacity: 1 }
    ],
    { duration: 360, easing: EASE_APPLE }
  );
}

// Se dispara una sola vez por cada transición a "tope alcanzado" (no en
// cada poll que repita el mismo estado — ver renderBadge).
function pulseLimitReachedCard() {
  unlockCard.classList.add("highlight");
  dimSiblings(true);
  punchUnlockCard();
  scheduleMotion(() => dimSiblings(false), 340);
}

// ---------- "¿Ya pagaste?": modo a la espera tras volver del checkout ----------
const CHECKOUT_AWAIT_MS = 24 * 60 * 60 * 1000;
let awaitingPayment = false;

function stopAwaitingBreath() {
  if (activateSummary) activateSummary.classList.remove("breathing");
}

function enterAwaitingMode() {
  awaitingPayment = true;
  if (activateDetails) activateDetails.open = true;
  if (activateSummary) {
    activateSummary.dataset.i18n = "awaitingHeadline";
    activateSummary.textContent = ui("awaitingHeadline");
    if (motionOn()) activateSummary.classList.add("breathing");
  }
  if (licenseKeyInput) licenseKeyInput.focus({ preventScroll: true });
}

// No confundir con stopAwaitingBreath: esto además borra checkoutOpenedAt
// y devuelve el título de la divulgación al genérico, para cuando la
// activación ya se resolvió (con éxito).
function clearAwaitingPayment() {
  awaitingPayment = false;
  stopAwaitingBreath();
  if (activateSummary && activateSummary.dataset.i18n === "awaitingHeadline") {
    activateSummary.dataset.i18n = "haveKey";
    activateSummary.textContent = ui("haveKey");
  }
  try {
    chrome.storage.local.remove("checkoutOpenedAt");
  } catch (e) {}
}

async function checkAwaitingPayment() {
  try {
    const result = await chrome.storage.local.get("checkoutOpenedAt");
    const openedAt = (result && result.checkoutOpenedAt) || 0;
    if (openedAt && Date.now() - openedAt < CHECKOUT_AWAIT_MS && !paywallUnlocked) {
      enterAwaitingMode();
    }
  } catch (e) {}
}

function openCheckout() {
  const url = License && License.CHECKOUT_URL;
  if (!url) return;
  try {
    chrome.storage.local.set({ checkoutOpenedAt: Date.now() });
  } catch (e) {}
  chrome.tabs.create({ url });
}

// ---------- Activando: pastilla FLIP + anillo-cometa + texto de estado ----------
function flipKeyToRing() {
  if (!motionOn() || !licenseKeyInput || !ring) return;
  if (typeof licenseKeyInput.getBoundingClientRect !== "function") return;
  const startRect = licenseKeyInput.getBoundingClientRect();
  const endRect = ring.getBoundingClientRect();
  if (!startRect.width && !endRect.width) return; // jsdom sin layout real

  const pill = document.createElement("span");
  pill.className = "key-pill";
  pill.textContent = "••••";
  pill.style.left = `${startRect.left + 8}px`;
  pill.style.top = `${startRect.top + startRect.height / 2 - 9}px`;
  document.body.appendChild(pill);

  const dx = endRect.left + endRect.width / 2 - (startRect.left + 8) - 15;
  const dy = endRect.top + endRect.height / 2 - (startRect.top + startRect.height / 2);
  const anim = waapi(
    pill,
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0 }
    ],
    { duration: 320, easing: EASE_APPLE, fill: "forwards" }
  );
  const cleanup = () => pill.remove();
  if (anim) {
    trackAnimation(anim);
    anim.finished.then(cleanup).catch(cleanup);
  } else {
    cleanup();
  }
}

function setRingLoading(on) {
  if (ring) ring.classList.toggle("loading", on);
}

function announceActivating(text) {
  if (!activateMsg) return;
  activateMsg.classList.remove("error", "ok");
  const apply = () => {
    activateMsg.textContent = text;
  };
  const outAnim = waapi(activateMsg, [{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: EASE_APPLE, fill: "forwards" });
  if (!outAnim) {
    apply();
    return;
  }
  trackAnimation(outAnim);
  outAnim.finished
    .then(() => {
      apply();
      waapi(activateMsg, [{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: EASE_APPLE, fill: "forwards" });
    })
    .catch(apply);
}

let activationActive = false;
let activationTimers = [];

function startActivationLoader() {
  resetMotion();
  activationActive = true;
  setRingLoading(true);
  flipKeyToRing();
  announceActivating(ui("activatingVerifying"));
  activationTimers.push(
    setTimeout(() => {
      if (activationActive) announceActivating(ui("activatingNow"));
    }, 700)
  );
  activationTimers.push(
    setTimeout(() => {
      if (activationActive) announceActivating(ui("activatingSlow"));
    }, 3000)
  );
}

function stopActivationLoader() {
  activationActive = false;
  activationTimers.forEach((id) => clearTimeout(id));
  activationTimers = [];
  setRingLoading(false);
}

// Sacudida estilo macOS en la clave inválida. Bajo movimiento reducido no
// hay sacudida en absoluto (.input-error en vez de .shake): solo el borde
// rojo, sin la animación de transform.
function shakeInput() {
  if (!licenseKeyInput) return;
  licenseKeyInput.classList.remove("shake", "input-error");
  if (!motionOn()) {
    licenseKeyInput.classList.add("input-error");
    setTimeout(() => licenseKeyInput.classList.remove("input-error"), 320);
    return;
  }
  void licenseKeyInput.offsetWidth;
  licenseKeyInput.classList.add("shake");
  setTimeout(() => licenseKeyInput.classList.remove("shake"), 320);
}

// ---------- Instante "pagado": la secuencia focal, de un solo uso ----------
function revertRingToIdle() {
  if (ring) ring.classList.remove("success");
  if (ringSvgBar) {
    ringSvgBar.style.stroke = "";
    ringSvgBar.style.opacity = "";
    ringSvgBar.style.strokeDashoffset = "";
  }
  if (ringCometArc) {
    ringCometArc.style.opacity = "";
    ringCometArc.style.animation = "";
  }
  if (ringGlyph) ringGlyph.style.opacity = "";
  [glyphCheck, glyphInfinity].forEach((g) => {
    if (!g) return;
    g.style.opacity = "";
    g.style.strokeDashoffset = "";
  });
}

function spawnConfetti() {
  if (!ringConfetti || !motionOn()) return;
  const colors = ["var(--cyan)", "var(--magenta)", "var(--violet)"];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span");
    bit.className = "bit";
    const color = colors[i % colors.length];
    bit.style.background = color;
    bit.style.boxShadow = `0 0 5px ${color}`;
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const dist = 30 + Math.random() * 18;
    const dx = Math.cos(angle) * dist - 2;
    const dy = Math.sin(angle) * dist - 2;
    ringConfetti.appendChild(bit);
    const anim = waapi(
      bit,
      [
        { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0 }
      ],
      { duration: 550 + Math.random() * 150, easing: EASE_APPLE, fill: "forwards" }
    );
    const cleanup = () => bit.remove();
    if (anim) {
      trackAnimation(anim);
      anim.finished.then(cleanup).catch(cleanup);
    } else {
      cleanup();
    }
  }
}

// Idempotente/interrumpible: resetMotion() al principio corta cualquier
// secuencia anterior (doble activación en la misma ventana), y cada fase
// solo toca estilos/clases propios — nunca deja un nodo de confeti vivo ni
// una clase pegada, porque revertRingToIdle() al final limpia todo.
function playPaidSequence() {
  resetMotion();
  const reduced = !motionOn();

  setRingLoading(false);
  if (ringCometArc) {
    ringCometArc.style.opacity = "0";
    ringCometArc.style.animation = "none";
  }
  if (ring) ring.classList.add("success");
  if (ringSvgBar) {
    ringSvgBar.style.stroke = "url(#brandGrad3)";
    ringSvgBar.style.opacity = "1";
    if (reduced) {
      ringSvgBar.style.strokeDashoffset = "0";
    } else {
      ringSvgBar.style.strokeDashoffset = "192";
      trackAnimation(
        waapi(ringSvgBar, [{ strokeDashoffset: 192 }, { strokeDashoffset: 0 }], {
          duration: 200,
          easing: EASE_APPLE,
          fill: "forwards"
        })
      );
    }
  }

  scheduleMotion(() => {
    if (ring && !reduced) {
      trackAnimation(
        waapi(ring, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], {
          duration: 260,
          easing: EASE_SPRING
        })
      );
    }
    if (ringGlyph) ringGlyph.style.opacity = "1";
    if (glyphCheck) {
      glyphCheck.style.opacity = "1";
      if (reduced) {
        glyphCheck.style.strokeDashoffset = "0";
      } else {
        trackAnimation(
          waapi(glyphCheck, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
            duration: 250,
            easing: EASE_APPLE,
            fill: "forwards"
          })
        );
      }
    }
  }, 150);

  scheduleMotion(() => {
    if (glyphCheck && glyphInfinity) {
      glyphInfinity.style.opacity = "1";
      if (reduced) {
        glyphCheck.style.opacity = "0";
        glyphInfinity.style.strokeDashoffset = "0";
      } else {
        trackAnimation(waapi(glyphCheck, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: EASE_APPLE, fill: "forwards" }));
        trackAnimation(waapi(glyphInfinity, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASE_APPLE, fill: "forwards" }));
        trackAnimation(
          waapi(glyphInfinity, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
            duration: 220,
            easing: EASE_APPLE,
            fill: "forwards"
          })
        );
      }
    }
    spawnConfetti();
  }, 400);

  scheduleMotion(() => {
    badgeTag.classList.add("shine");
    setTimeout(() => badgeTag.classList.remove("shine"), 700);
    playUnlockSheetExit();
    startLabelLocked = false;
    morphStartButtonLabel(ui("startBtn"));
  }, 500);

  scheduleMotion(() => {
    if (borderSweep) {
      borderSweep.classList.add("sweep");
      setTimeout(() => borderSweep.classList.remove("sweep"), 950);
    }
  }, 700);

  scheduleMotion(revertRingToIdle, 1650);
}

const badgeTag = document.getElementById("badgeTag");
const unlockCard = document.getElementById("unlockCard");
const donateCard = document.getElementById("donateCard");
const buyBtn = document.getElementById("buyBtn");
// El desplegable "¿ya pagaste?" ya no se abre/cierra solo nada más: en modo
// "a la espera" (ver enterAwaitingMode) este archivo lo fuerza abierto.
const activateDetails = document.getElementById("activateDetails");
const activateSummary = document.getElementById("activateSummary");
const licenseKeyInput = document.getElementById("licenseKeyInput");
const activateBtn = document.getElementById("activateBtn");
const activateMsg = document.getElementById("activateMsg");
const startBtnLabel = document.getElementById("startBtnLabel");

// ---------------------------------------------------------------------------
// Elementos de la coreografía del anillo (cargando licencia / instante
// pagado). Todas opcionales por si algún día se recorta el markup en un
// test: motionOn() de abajo revisa que existan antes de animar.
// ---------------------------------------------------------------------------
const ringSvgBar = ring ? ring.querySelector(".bar") : null;
const ringCometArc = ring ? ring.querySelector(".comet-arc") : null;
const ringGlyph = ring ? ring.querySelector(".ring-glyph") : null;
const glyphCheck = ring ? ring.querySelector(".glyph-check") : null;
const glyphInfinity = ring ? ring.querySelector(".glyph-infinity") : null;
const ringConfetti = document.getElementById("ringConfetti");
const borderSweep = document.getElementById("borderSweep");

// Licencia tal como la devolvió el merge local+sync, para poder revalidarla
// y para saber qué guardar si cambia. El resto del estado de pago vive en
// variables sueltas (no en este objeto) porque STATUS manda campos planos,
// no una licencia completa.
let cachedLicenseForRevalidation = null;
let paywallUnlocked = false;
let paywallRemaining = (License && License.FREE_LIMIT) || 100;
// Se guarda (viene de STATUS/storage) aunque hoy nada lo muestre: el badge
// usa remainingFree directo, no "restante de freeLimit".
let paywallFreeLimit = (License && License.FREE_LIMIT) || 100;
let paywallLimitReached = false;
let activating = false;
// Arranca igual que el markup (visible): el primer renderBadge() de más
// abajo no debe animar un montaje que ya está pintado.
unlockCardShown = !unlockCard.hidden;
// Se combina con el bloqueo de pago: ninguno de los dos puede habilitar
// Iniciar si el otro lo tiene apagado.
let startBtnDisabledByRun = false;

let lastLimitEmphasized = false;

function applyStartLock() {
  startBtn.disabled = startBtnDisabledByRun || (paywallLimitReached && !paywallUnlocked);
  updateStartButtonLabel();
}

function renderBuyButtonAvailability() {
  const url = License ? License.CHECKOUT_URL : "";
  if (!url) {
    buyBtn.disabled = true;
    buyBtn.title = ui("buyBtnUnavailable");
  } else {
    buyBtn.disabled = false;
    buyBtn.removeAttribute("title");
  }
}

function setActivateLoading(loading) {
  activating = loading;
  activateBtn.disabled = loading;
  licenseKeyInput.disabled = loading;
  activateBtn.textContent = ui(loading ? "activateBtnLoading" : "activateBtn");
}

// Pinta el badge (GRATIS/N gratis vs PRO) y decide qué tarjeta se ve.
function renderBadge() {
  badgeTag.classList.toggle("pro", paywallUnlocked);
  badgeTag.textContent = paywallUnlocked ? ui("tagPro") : ui("badgeFree").replace("{n}", paywallRemaining);

  // syncUnlockCardVisibility solo anima un montaje/desmontaje real (p.ej.
  // una licencia revocada por revalidación hace reaparecer la tarjeta de
  // desbloqueo); llamarla con el mismo valor que ya tiene no repite nada,
  // así que es seguro invocarla en cada sondeo de 800ms.
  syncUnlockCardVisibility(!paywallUnlocked);
  if (!paywallUnlocked) {
    unlockCard.classList.toggle("highlight", paywallLimitReached);
  }

  // El "punch" + atenuado de hermanos solo juega la primera vez que se
  // llega al tope, no en cada sondeo que repita limitReached:true.
  const limitNow = paywallLimitReached && !paywallUnlocked;
  if (limitNow && !lastLimitEmphasized) pulseLimitReachedCard();
  lastLimitEmphasized = limitNow;

  applyStartLock();
}

// Punto único de entrada para cualquier novedad de pago, venga de donde
// venga (storage al abrir, STATUS mientras se sondea, la respuesta de
// START, o una activación recién hecha en esta misma ventana).
function setPaywallState(patch) {
  if (patch.unlocked !== undefined) paywallUnlocked = !!patch.unlocked;
  if (patch.remainingFree !== undefined) paywallRemaining = patch.remainingFree;
  if (patch.freeLimit !== undefined) paywallFreeLimit = patch.freeLimit;
  if (patch.limitReached !== undefined) paywallLimitReached = !!patch.limitReached;
  renderBadge();
}

function hasSyncStorage() {
  try {
    return !!(chrome.storage && chrome.storage.sync);
  } catch (e) {
    return false;
  }
}

// Mismo criterio que content.js: si hay chrome.storage.sync, se mergea con
// local (el gratis-restantes y la licencia activa pueden venir de otro
// perfil/reinstalación); si no está disponible o tira, se cae a local solo.
async function loadPaywallFromStorage() {
  if (!License) return { license: null, lifetime: 0 };
  const local = chrome.storage.local;
  if (hasSyncStorage()) {
    try {
      const sync = chrome.storage.sync;
      const [license, lifetime] = await Promise.all([
        License.loadLicenseMerged(local, sync),
        License.loadLifetimeMerged(local, sync)
      ]);
      return { license, lifetime };
    } catch (e) {
      // sigue abajo con el camino solo-local
    }
  }
  const [license, lifetime] = await Promise.all([License.loadLicense(local), License.loadLifetime(local)]);
  return { license, lifetime };
}

function errorMessageFor(error) {
  switch (error) {
    case "empty":
      return ui("errEmpty");
    case "network":
      return ui("errNetwork");
    case "limit":
      return ui("errLimit");
    case "wrong_product":
      return ui("errWrongProduct");
    default:
      return ui("errInvalid");
  }
}

async function initPaywall() {
  if (!License) return;

  const { license, lifetime } = await loadPaywallFromStorage();
  cachedLicenseForRevalidation = license;
  // Esta lectura de storage arrancó al abrir la popup, pero puede terminar
  // después de un START/activación que ya cambió unlocked/limitReached
  // mientras tanto (storage real tarda algo, por poco que sea): con un OR
  // en vez de pisar directo, una foto vieja nunca puede destrabar algo que
  // ya se trabó, ni "destrabar" algo que una activación ya desbloqueó.
  setPaywallState({
    unlocked: paywallUnlocked || License.isUnlocked(license),
    remainingFree: License.remainingFree(lifetime),
    freeLimit: License.FREE_LIMIT,
    limitReached: paywallLimitReached || License.isLimitReached(lifetime, license)
  });

  paywallStateSettled = true;

  // Si se volvió del checkout hace menos de 24h y todavía no es PRO, la
  // tarjeta arranca ya en modo "a la espera" (ver enterAwaitingMode).
  checkAwaitingPayment();

  // La revalidación corre en segundo plano y nunca bloquea la UI: si el
  // servidor no responde, needsRevalidation vuelve a dar true en la próxima
  // apertura y se reintenta ahí.
  if (!License.needsRevalidation(license, Date.now())) return;
  try {
    const result = await License.revalidateLicense(license);
    if (!result.changed) return;
    cachedLicenseForRevalidation = result.license;
    // Una licencia revocada tiene que llegar a local Y a sync: si solo se
    // escribiera en local, la copia activa que quedó en sync la resucitaría
    // en el próximo loadLicenseMerged (de este popup o de content.js).
    await License.saveLicenseEverywhere(result.license, chrome.storage.local, chrome.storage.sync);
    setPaywallState({
      unlocked: License.isUnlocked(result.license),
      limitReached: License.isLimitReached(lifetime, result.license)
    });
  } catch (e) {
    // revalidateLicense ya no tira (devuelve changed:false en cualquier
    // falla de red/parseo); esto es un cinturón extra para saveLicense.
  }
}

async function handleActivate() {
  if (!License || activating) return;

  const key = licenseKeyInput.value;
  activateMsg.classList.remove("error", "ok");
  setActivateLoading(true);
  startActivationLoader();

  let result;
  try {
    result = await License.activateLicense(key, { instanceName: `Chrome ${navigator.platform}` });
  } catch (e) {
    result = { ok: false, error: "network" };
  }

  stopActivationLoader();

  if (result.ok) {
    cachedLicenseForRevalidation = result.license;
    try {
      await License.saveLicenseEverywhere(result.license, chrome.storage.local, chrome.storage.sync);
    } catch (e) {}
    licenseKeyInput.value = "";
    activateMsg.textContent = ui("activateSuccess");
    activateMsg.classList.add("ok");
    clearAwaitingPayment();
    setPaywallState({ unlocked: true, limitReached: false });
    playPaidSequence();
    // El foco sigue al botón que vuelve a estar disponible, no se queda en
    // un input que ya hizo su trabajo.
    startBtn.focus({ preventScroll: true });
    // content.js la recoge sola: chrome.storage.onChanged en una corrida
    // activa, o el próximo START si está detenido.
  } else {
    activateMsg.textContent = errorMessageFor(result.error);
    activateMsg.classList.add("error");
    shakeInput();
  }

  setActivateLoading(false);
}

renderBuyButtonAvailability();
setActivateLoading(false);
renderBadge();
initPaywall();

buyBtn.addEventListener("click", openCheckout);

activateBtn.addEventListener("click", handleActivate);

// Enter dentro del input envía, igual que un formulario, sin necesitar un
// <form> (ese recargaría la popup si algo se escapara del preventDefault).
licenseKeyInput.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  handleActivate();
});

// La respiración del modo "a la espera" se apaga en cuanto hay interacción
// real con el input, no solo al activar.
licenseKeyInput.addEventListener("focus", stopAwaitingBreath);
licenseKeyInput.addEventListener("input", stopAwaitingBreath);

let selectedCurrency = "ars";

function positionDolarappSlider(btn) {
  if (!btn) return;
  dolarappSlider.style.width = `${btn.offsetWidth}px`;
  dolarappSlider.style.transform = `translateX(${btn.offsetLeft - 2}px)`;
}

// Crossfade corto al cambiar de moneda en vez de reemplazar el contenido
// de golpe, para evitar el salto brusco del chip.
function renderDolarapp() {
  const swap = () => {
    const acc = DOLARAPP_ACCOUNTS[selectedCurrency];
    const fieldsHtml = acc.fields
      .map(([labelKey, value]) => `<div>${ui(labelKey)}: <b>${value}</b></div>`)
      .join("");
    dolarappChip.innerHTML = `<span class="fields">${fieldsHtml}</span>`;
    dolarappChip.classList.remove("swap");
  };
  if (!dolarappChip.innerHTML.trim()) {
    swap();
  } else {
    dolarappChip.classList.add("swap");
    setTimeout(swap, 180);
  }
}

dolarappTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-currency]");
  if (!btn) return;
  selectedCurrency = btn.dataset.currency;
  dolarappTabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
  positionDolarappSlider(btn);
  renderDolarapp();
});
positionDolarappSlider(dolarappTabs.querySelector(".active"));

const ratePrompt = document.getElementById("ratePrompt");
const rateBody = document.getElementById("rateBody");
const rateNowBtn = document.getElementById("rateNowBtn");
const rateLaterBtn = document.getElementById("rateLaterBtn");
const wrapEl = document.querySelector(".wrap");

let rateState = { rated: false, snoozeUntil: 0 };
let ratePromptShown = false;
let rateRemoved = 0;
let rateReturnFocus = null;

let rateStateLoaded = false;
chrome.storage.local.get({ rateState: null }, (data) => {
  if (data.rateState) rateState = { ...rateState, ...data.rateState };
  rateStateLoaded = true;
});

function persistRateState(patch) {
  rateState = { ...rateState, ...patch };
  chrome.storage.local.set({ rateState });
}

function renderRateBody(n) {
  rateBody.innerHTML = ui("rateBody").replace("{n}", n);
}

// Mostrarlo ya cuenta como un intento: si cierran el popup sin responder,
// el snooze corto evita que el pedido vuelva a saltar en la próxima apertura.
function maybeShowRatePrompt(removedNow) {
  if (!rateStateLoaded || ratePromptShown || rateState.rated) return;
  if (removedNow < RATE_MIN_REMOVED) return;
  if (Date.now() < rateState.snoozeUntil) return;

  ratePromptShown = true;
  rateRemoved = removedNow;
  renderRateBody(rateRemoved);

  // inert saca el panel de abajo del orden de tabulación y del árbol de
  // accesibilidad de una sola vez, así que no hace falta trampa de foco.
  rateReturnFocus = document.activeElement;
  wrapEl.inert = true;
  ratePrompt.classList.add("show");
  rateNowBtn.focus({ preventScroll: true });

  persistRateState({ snoozeUntil: Date.now() + RATE_SNOOZE_MS / 3 });
}

function closeRatePrompt() {
  if (!ratePrompt.classList.contains("show")) return;
  ratePrompt.classList.remove("show");
  wrapEl.inert = false;
  if (rateReturnFocus && rateReturnFocus.focus) {
    rateReturnFocus.focus({ preventScroll: true });
  }
}

rateNowBtn.addEventListener("click", () => {
  persistRateState({ rated: true });
  closeRatePrompt();
  chrome.tabs.create({ url: REVIEW_URL });
});

rateLaterBtn.addEventListener("click", () => {
  persistRateState({ snoozeUntil: Date.now() + RATE_SNOOZE_MS });
  closeRatePrompt();
});

// Escape se lee como "ahora no", no como "no me lo muestres más".
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !ratePrompt.classList.contains("show")) return;
  e.preventDefault();
  persistRateState({ snoozeUntil: Date.now() + RATE_SNOOZE_MS });
  closeRatePrompt();
});

let selectedSpeed = "rapido";
let lastRemoved = 0;
let lastRunning = null;

function applyLanguage(lang) {
  if (!UI[lang]) return;
  currentLang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (UI[lang][key] !== undefined) el.textContent = UI[lang][key];
  });
  // El input de la clave de licencia no tiene texto visible que traducir:
  // su aria-label y su placeholder van por atributos propios.
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const key = el.dataset.i18nAria;
    if (UI[lang][key] !== undefined) el.setAttribute("aria-label", UI[lang][key]);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (UI[lang][key] !== undefined) el.setAttribute("placeholder", UI[lang][key]);
  });

  appTitle.textContent = ui("appTitle");
  donateText.innerHTML = ui("donateText");
  if (ratePromptShown) renderRateBody(rateRemoved);
  renderDolarapp();
  // Texto del badge/tarjeta de desbloqueo (fuera del barrido data-i18n
  // porque son dinámicos: badgeTag interpola {n}, activateBtn depende de
  // si está "activando…", y el título del botón de compra depende de si
  // CHECKOUT_URL está configurada).
  renderBadge();
  renderBuyButtonAvailability();
  setActivateLoading(activating);
  document.documentElement.lang = lang;

  langGroup.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === lang);
  });

  lastRunning = null;
  pollStatus();
}

async function getTikTokTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return null;
  // Chequeo de hostname real, no substring: un ".includes('tiktok.com')"
  // deja pasar cualquier URL que solo contenga ese texto (ej. un query
  // param en un sitio ajeno), habilitando inyectar content.js fuera de
  // TikTok vía el fallback de executeScript de abajo.
  let hostname;
  try {
    hostname = new URL(tab.url).hostname;
  } catch (e) {
    return null;
  }
  if (hostname !== "www.tiktok.com") return null;
  return tab;
}

async function sendToContent(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (e) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content.js"]
      });
      return await chrome.tabs.sendMessage(tabId, message);
    } catch (e2) {
      return null;
    }
  }
}

function renderStatus(status) {
  if (!status) {
    statusText.textContent = ui("statusNoConn");
    statusText.style.color = "var(--text-dim)";
    dot.classList.remove("on");
    ring.classList.remove("spinning");
    hintText.textContent = ui("hintNoConn");
    // Sin pestaña de TikTok no hay STATUS, pero el candado de pago (si está
    // puesto) sigue valiendo: no se vuelve a habilitar Iniciar por salir
    // del perfil.
    applyStartLock();
    return;
  }

  // Badge y tarjeta de desbloqueo al día con lo que ve content.js: el valor
  // de storage de initPaywall es el de apertura, este es el que se mantiene
  // mientras la popup queda abierta sondeando.
  if (
    status.unlocked !== undefined ||
    status.remainingFree !== undefined ||
    status.freeLimit !== undefined ||
    status.limitReached !== undefined
  ) {
    // status.limitReached es una bandera de la corrida (recién se pone en
    // true cuando se intenta un START o un bucle choca con el tope): antes
    // de ese primer intento puede seguir en false aunque remainingFree ya
    // esté en 0. Se refuerza con los números, que STATUS sí recalcula
    // siempre, para que la tarjeta se resalte sin esperar a ese intento.
    const outOfFreeQuota = status.remainingFree !== undefined && status.remainingFree <= 0 && !status.unlocked;
    setPaywallState({
      unlocked: status.unlocked,
      remainingFree: status.remainingFree,
      freeLimit: status.freeLimit,
      limitReached: !!status.limitReached || outOfFreeQuota
    });
  }

  const n = status.removed ?? 0;
  if (n !== lastRemoved) {
    removedCount.textContent = n;
    removedCount.classList.remove("bump");
    void removedCount.offsetWidth;
    removedCount.classList.add("bump");
    ring.classList.remove("zap");
    void ring.offsetWidth;
    ring.classList.add("zap");
    lastRemoved = n;
  }

  const pending = status.pending ?? 0;
  const finished = !status.running && !!status.finished;
  pendingCount.textContent = pending;
  rescuedCount.textContent = status.rescued ?? 0;

  // Terminada la corrida ya no queda nada en repesca: ese número pasa a ser
  // lo que no se pudo eliminar. Se cambia la clave data-i18n y no solo el
  // texto para que applyLanguage traduzca la etiqueta correcta.
  const pendingKey = finished ? "pendingLabelDone" : "pendingLabel";
  if (pendingLabel && pendingLabel.dataset.i18n !== pendingKey) {
    pendingLabel.dataset.i18n = pendingKey;
    pendingLabel.textContent = ui(pendingKey);
  }

  if (status.speed && status.speed !== selectedSpeed) {
    selectedSpeed = status.speed;
    highlightSpeed(selectedSpeed);
  }

  if (status.running) {
    statusText.textContent = ui("statusRunning");
    statusText.style.color = "var(--cyan)";
    dot.classList.add("on");
    ring.classList.add("spinning");
    statusLine.classList.remove("idle");
    hintText.textContent = status.message || ui("hintRunning");
    startBtnDisabledByRun = true;
    stopBtn.disabled = false;
  } else {
    // Que la corrida haya terminado no quiere decir que haya salido bien:
    // antes mostraba "Completado ✔" en cian aunque no hubiera quitado
    // ninguno y todos quedaran pendientes. Con pendientes va en ámbar.
    let headline = "statusIdle";
    let color = "var(--text-dim)";
    if (finished && pending > 0) {
      headline = n === 0 ? "statusFailed" : "statusDonePending";
      color = "var(--warn)";
    } else if (finished) {
      headline = "statusDone";
      color = "var(--cyan)";
    }
    statusText.textContent = ui(headline);
    statusText.style.color = color;
    dot.classList.remove("on");
    ring.classList.remove("spinning");
    statusLine.classList.add("idle");
    hintText.textContent = status.message || ui("hintIdle");
    // Entre Detener y la salida real del bucle, content.js rechaza START
    // para no dejar dos bucles clickeando el mismo reproductor: Iniciar
    // queda apagado y el hint muestra su "Deteniendo…" hasta que termine.
    startBtnDisabledByRun = !!status.stopping;
    stopBtn.disabled = true;
    if (status.finished) maybeShowRatePrompt(n);
  }
  applyStartLock();
  lastRunning = status.running;
}

async function pollStatus() {
  const tab = await getTikTokTab();
  if (!tab) {
    renderStatus(null);
    return;
  }
  const status = await sendToContent(tab.id, { action: "STATUS" });
  renderStatus(status);
}

setInterval(pollStatus, 800);

chrome.storage.local.get({ lang: "es" }, (data) => {
  applyLanguage(UI[data.lang] ? data.lang : "es");
});

langGroup.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-lang]");
  if (!btn || btn.dataset.lang === currentLang) return;

  const lang = btn.dataset.lang;
  applyLanguage(lang);
  chrome.storage.local.set({ lang });

  const tab = await getTikTokTab();
  if (tab) sendToContent(tab.id, { action: "SET_LANG", lang });
});

function highlightSpeed(speed) {
  speedGroup.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("active", b.dataset.speed === speed);
  });
}

speedGroup.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-speed]");
  if (!btn) return;
  selectedSpeed = btn.dataset.speed;
  highlightSpeed(selectedSpeed);

  const tab = await getTikTokTab();
  if (tab) sendToContent(tab.id, { action: "SET_SPEED", speed: selectedSpeed });
});

const thanksToast = document.getElementById("thanksToast");
// donateCard ya se tomó más arriba (junto con el resto del paywall) por su
// id, que es el mismo elemento que antes se buscaba acá por su clase.
let thanksTimer = null;

function showThanks() {
  thanksToast.textContent = ui("thanksMsg");
  thanksToast.classList.add("show");
  donateCard.classList.add("highlight");
  clearTimeout(thanksTimer);
  thanksTimer = setTimeout(() => {
    thanksToast.classList.remove("show");
    donateCard.classList.remove("highlight");
  }, 6000);
}

startBtn.addEventListener("click", async () => {
  // Botón morfeado a "Desbloquear — $2.99": en vez de arrancar una corrida
  // que de todos modos content.js va a rechazar, abre el checkout y
  // resalta la tarjeta que ya tiene la explicación completa.
  if (startLabelLocked) {
    pulseLimitReachedCard();
    openCheckout();
    return;
  }

  const tab = await getTikTokTab();
  if (!tab) {
    hintText.textContent = ui("hintOpenProfile");
    return;
  }
  const res = await sendToContent(tab.id, { action: "START", speed: selectedSpeed, lang: currentLang });
  // START puede rechazar por tope gratuito alcanzado ({ ok:false,
  // limitReached:true }): resalta la tarjeta de desbloqueo ya mismo, sin
  // esperar al próximo sondeo de STATUS.
  if (res && res.limitReached) setPaywallState({ limitReached: true });
  // Si START vuelve rechazado ({ ok: false, stopping: true }, el bucle
  // anterior todavía está frenando) o no llega, no arrancó nada y no se
  // agradece como si hubiera arrancado. El poll sigue igual y muestra
  // "Deteniendo…" hasta que Iniciar se pueda volver a usar.
  if (res && res.ok) showThanks();
  pollStatus();
});

stopBtn.addEventListener("click", async () => {
  const tab = await getTikTokTab();
  if (!tab) return;
  await sendToContent(tab.id, { action: "STOP" });
  pollStatus();
});

donateBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: DONATION_URL });
});

kofiBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: KOFI_URL });
});

document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;

  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);

  const ripple = document.createElement("span");
  ripple.className = "ripple";

  if (btn.id === "stopBtn" || btn.id === "donateBtn") {
    ripple.classList.add("magenta");
  } else if (btn.id === "startBtn") {
    // sin clase: blanco por defecto sobre el degradado
  } else {
    ripple.classList.add("cyan");
  }

  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

  btn.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove());
});
