"use strict";

// License module: free-limit math and Lemon Squeezy license-key
// activation/validation. Loaded in three contexts with no bundler:
//   - as a classic content script (before content.js)
//   - as a <script> in popup.html
//   - via require() in Node tests
// so it attaches to globalThis.RepostLicense and also exports through
// module.exports when a CommonJS `module` exists.
(function (global) {
  // How many removals are free before a license unlock is required.
  const FREE_LIMIT = 100;

  // Lemon Squeezy store/product IDs used to reject a key activated against
  // a different product. 0 is a placeholder meaning "skip this check" so
  // test mode works before the real IDs are known.
  // TODO: set real Lemon Squeezy IDs
  const LS_STORE_ID = 0;
  // TODO: set real Lemon Squeezy IDs
  const LS_PRODUCT_ID = 0;

  // Lemon Squeezy checkout URL for the one-time unlock purchase.
  // TODO: set the real Lemon Squeezy checkout URL
  const CHECKOUT_URL = "";

  // How often an already-active license is revalidated against the API.
  const REVALIDATE_MS = 7 * 24 * 60 * 60 * 1000;

  // chrome.storage.local keys.
  const LICENSE_KEY = "license";
  const LIFETIME_KEY = "lifetimeRemoved";

  const API_BASE = "https://api.lemonsqueezy.com/v1/licenses";

  const DEFAULT_INSTANCE_NAME = "TikTok Repost Remover";

  // True only when the license was activated and is still considered good
  // locally (actual staleness/revocation is handled by revalidateLicense).
  function isUnlocked(license) {
    return !!(license && license.status === "active");
  }

  // How many free removals are left, floor 0.
  function remainingFree(lifetime) {
    return Math.max(0, FREE_LIMIT - (lifetime | 0));
  }

  // True when the free quota is exhausted and no active license covers it.
  function isLimitReached(lifetime, license) {
    return !isUnlocked(license) && remainingFree(lifetime) <= 0;
  }

  // True when an unlocked license is due for a revalidation call.
  function needsRevalidation(license, now) {
    if (!isUnlocked(license)) return false;
    const validatedAt = license.validatedAt || 0;
    return (now || 0) - validatedAt >= REVALIDATE_MS;
  }

  function buildFormBody(fields) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== null) params.set(key, String(value));
    }
    return params.toString();
  }

  // Rate limiting and server errors say nothing about the key itself.
  function isTransientStatus(status) {
    return status === 429 || status >= 500;
  }

  function errorKindFromMessage(message) {
    const text = String(message || "").toLowerCase();
    return text.includes("activation limit") ? "limit" : "invalid";
  }

  // Pure/injectable: does not touch chrome.storage. Activates `key` against
  // the Lemon Squeezy License API and returns a plain result object, never
  // throwing.
  async function activateLicense(key, options = {}) {
    const {
      fetchImpl = global.fetch,
      now = Date.now(),
      instanceName = DEFAULT_INSTANCE_NAME,
      storeId = LS_STORE_ID,
      productId = LS_PRODUCT_ID
    } = options;

    const trimmedKey = String(key || "").trim();
    if (!trimmedKey) return { ok: false, error: "empty" };

    let response;
    try {
      response = await fetchImpl(`${API_BASE}/activate`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: buildFormBody({ license_key: trimmedKey, instance_name: instanceName })
      });
    } catch {
      return { ok: false, error: "network" };
    }

    if (isTransientStatus(response.status)) return { ok: false, error: "network" };

    let data;
    try {
      data = await response.json();
    } catch {
      return { ok: false, error: "network" };
    }

    if (data.activated !== true) {
      return { ok: false, error: errorKindFromMessage(data.error), message: data.error || "" };
    }

    const meta = data.meta || {};
    const storeMismatch = storeId && meta.store_id !== storeId;
    const productMismatch = productId && meta.product_id !== productId;
    if (storeMismatch || productMismatch) {
      return { ok: false, error: "wrong_product" };
    }

    const instance = data.instance || {};
    return {
      ok: true,
      license: {
        key: trimmedKey,
        instanceId: instance.id,
        status: "active",
        validatedAt: now,
        email: meta.customer_email || ""
      }
    };
  }

  // Revalidates an already-active license. Any network/parsing hiccup or a
  // server-side 5xx is treated as a grace period: the stored license is
  // kept as-is rather than being revoked on a transient failure.
  async function revalidateLicense(license, options = {}) {
    const { fetchImpl = global.fetch, now = Date.now() } = options;

    if (!needsRevalidation(license, now)) return { changed: false, license };

    let response;
    try {
      response = await fetchImpl(`${API_BASE}/validate`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: buildFormBody({ license_key: license.key, instance_id: license.instanceId })
      });
    } catch {
      return { changed: false, license };
    }

    if (isTransientStatus(response.status)) return { changed: false, license };

    let data;
    try {
      data = await response.json();
    } catch {
      return { changed: false, license };
    }

    // Only an explicit verdict revokes; an error payload without `valid` is
    // treated as transient.
    if (typeof data.valid !== "boolean") return { changed: false, license };

    const remoteStatus = data.license_key && data.license_key.status;
    const explicitlyInvalid = data.valid === false || remoteStatus === "disabled" || remoteStatus === "expired";

    if (explicitlyInvalid) {
      return { changed: true, license: { ...license, status: "revoked", validatedAt: now } };
    }

    return { changed: true, license: { ...license, validatedAt: now } };
  }

  // Storage helpers: take a chrome.storage.local-like object with a
  // promise-returning get()/set() API.
  async function saveLicense(license, storage) {
    await storage.set({ [LICENSE_KEY]: license });
  }

  async function loadLicense(storage) {
    const result = await storage.get(LICENSE_KEY);
    return (result && result[LICENSE_KEY]) || null;
  }

  async function loadLifetime(storage) {
    const result = await storage.get(LIFETIME_KEY);
    return (result && result[LIFETIME_KEY]) | 0;
  }

  const api = {
    FREE_LIMIT,
    LS_STORE_ID,
    LS_PRODUCT_ID,
    CHECKOUT_URL,
    REVALIDATE_MS,
    LICENSE_KEY,
    LIFETIME_KEY,
    API_BASE,
    isUnlocked,
    remainingFree,
    isLimitReached,
    needsRevalidation,
    activateLicense,
    revalidateLicense,
    saveLicense,
    loadLicense,
    loadLifetime
  };

  global.RepostLicense = api;

  if (typeof module !== "undefined") {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
