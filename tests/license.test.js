"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const License = require("../license.js");

const {
  FREE_LIMIT,
  API_BASE,
  REVALIDATE_MS,
  LICENSE_KEY,
  LIFETIME_KEY,
  isUnlocked,
  remainingFree,
  isLimitReached,
  needsRevalidation,
  activateLicense,
  revalidateLicense,
  saveLicense,
  loadLicense,
  loadLifetime,
  loadLifetimeMerged,
  loadLicenseMerged,
  saveLicenseEverywhere
} = License;

// In-memory stand-in for a chrome.storage.local-like object: a
// promise-returning get()/set() API, nothing else.
function createFakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    get(keys) {
      if (keys == null) return Promise.resolve({ ...data });
      if (typeof keys === "string") {
        return Promise.resolve(keys in data ? { [keys]: data[keys] } : {});
      }
      const out = {};
      for (const key of keys) if (key in data) out[key] = data[key];
      return Promise.resolve(out);
    },
    set(items) {
      Object.assign(data, items);
      return Promise.resolve();
    }
  };
}

// Fake fetch: records every call and returns the given response (or the
// next one in an array of responses, repeating the last entry).
function createFakeFetch(responses) {
  const calls = [];
  let index = 0;
  const impl = async (url, init) => {
    calls.push({ url, init });
    const list = Array.isArray(responses) ? responses : [responses];
    const response = list[Math.min(index, list.length - 1)];
    index += 1;
    if (response instanceof Error) throw response;
    return response;
  };
  impl.calls = calls;
  return impl;
}

function jsonResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

test("isUnlocked: true only for an active license", () => {
  assert.equal(isUnlocked({ status: "active" }), true);
  assert.equal(isUnlocked({ status: "revoked" }), false);
  assert.equal(isUnlocked(null), false);
  assert.equal(isUnlocked(undefined), false);
});

test("remainingFree: floors at 0 and tracks FREE_LIMIT", () => {
  assert.equal(FREE_LIMIT, 100);
  assert.equal(remainingFree(0), 100);
  assert.equal(remainingFree(99), 1);
  assert.equal(remainingFree(100), 0);
  assert.equal(remainingFree(150), 0);
});

test("isLimitReached: respects an active license and the free quota", () => {
  assert.equal(isLimitReached(100, null), true);
  assert.equal(isLimitReached(50, null), false);
  assert.equal(isLimitReached(150, { status: "active" }), false);
  assert.equal(isLimitReached(150, { status: "revoked" }), true);
});

test("needsRevalidation: only for a stale, active license", () => {
  const now = 1_000_000_000;
  assert.equal(needsRevalidation(null, now), false);
  assert.equal(needsRevalidation({ status: "revoked", validatedAt: 0 }, now), false);
  assert.equal(
    needsRevalidation({ status: "active", validatedAt: now - REVALIDATE_MS + 1 }, now),
    false
  );
  assert.equal(
    needsRevalidation({ status: "active", validatedAt: now - REVALIDATE_MS }, now),
    true
  );
});

test("activateLicense: empty key never calls fetch", async () => {
  const fetchImpl = createFakeFetch(jsonResponse(200, { activated: true }));
  const result = await activateLicense("   ", { fetchImpl });
  assert.deepEqual(result, { ok: false, error: "empty" });
  assert.equal(fetchImpl.calls.length, 0);
});

test("activateLicense: network failure", async () => {
  const fetchImpl = createFakeFetch(new Error("offline"));
  const result = await activateLicense("key-1", { fetchImpl });
  assert.deepEqual(result, { ok: false, error: "network" });
});

test("activateLicense: success builds a license and uses the default IDs as skip-check", async () => {
  const fetchImpl = createFakeFetch(
    jsonResponse(200, {
      activated: true,
      instance: { id: "inst-1" },
      meta: { store_id: 999, product_id: 999, customer_email: "buyer@example.com" }
    })
  );
  const result = await activateLicense(" key-1 ", { fetchImpl, now: 1234 });
  assert.deepEqual(result, {
    ok: true,
    license: {
      key: "key-1",
      instanceId: "inst-1",
      status: "active",
      validatedAt: 1234,
      email: "buyer@example.com"
    }
  });
});

test("activateLicense: activation limit message maps to 'limit'", async () => {
  const fetchImpl = createFakeFetch(
    jsonResponse(200, { activated: false, error: "Activation limit reached for this key" })
  );
  const result = await activateLicense("key-1", { fetchImpl });
  assert.equal(result.ok, false);
  assert.equal(result.error, "limit");
  assert.equal(result.message, "Activation limit reached for this key");
});

test("activateLicense: any other rejection maps to 'invalid'", async () => {
  const fetchImpl = createFakeFetch(jsonResponse(200, { activated: false, error: "license_key not found" }));
  const result = await activateLicense("key-1", { fetchImpl });
  assert.equal(result.ok, false);
  assert.equal(result.error, "invalid");
  assert.equal(result.message, "license_key not found");
});

test("activateLicense: wrong store/product id is rejected via the storeId/productId parameters", async () => {
  const fetchImpl = createFakeFetch(
    jsonResponse(200, {
      activated: true,
      instance: { id: "inst-1" },
      meta: { store_id: 111, product_id: 222 }
    })
  );
  const result = await activateLicense("key-1", { fetchImpl, storeId: 999, productId: 222 });
  assert.deepEqual(result, { ok: false, error: "wrong_product" });
});

test("activateLicense: sends the expected method, URL, headers and body", async () => {
  const fetchImpl = createFakeFetch(jsonResponse(200, { activated: true, instance: { id: "x" }, meta: {} }));
  await activateLicense("key-1", { fetchImpl, instanceName: "My Device" });
  assert.equal(fetchImpl.calls.length, 1);
  const { url, init } = fetchImpl.calls[0];
  assert.equal(url, `${API_BASE}/activate`);
  assert.equal(init.method, "POST");
  assert.equal(init.headers.Accept, "application/json");
  assert.equal(init.headers["Content-Type"], "application/x-www-form-urlencoded");
  const body = new URLSearchParams(init.body);
  assert.equal(body.get("license_key"), "key-1");
  assert.equal(body.get("instance_name"), "My Device");
});

test("revalidateLicense: fresh license never calls fetch", async () => {
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: true, license_key: { status: "active" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 1_000_000_000 };
  const result = await revalidateLicense(license, { fetchImpl, now: 1_000_000_000 + 1 });
  assert.deepEqual(result, { changed: false, license });
  assert.equal(fetchImpl.calls.length, 0);
});

test("revalidateLicense: stale and valid updates validatedAt and keeps status", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: true, license_key: { status: "active" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, {
    changed: true,
    license: { key: "k", instanceId: "i", status: "active", validatedAt: now }
  });
  assert.equal(fetchImpl.calls[0].url, `${API_BASE}/validate`);
  const body = new URLSearchParams(fetchImpl.calls[0].init.body);
  assert.equal(body.get("license_key"), "k");
  assert.equal(body.get("instance_id"), "i");
});

test("revalidateLicense: stale and disabled revokes the license", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: true, license_key: { status: "disabled" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, {
    changed: true,
    license: { key: "k", instanceId: "i", status: "revoked", validatedAt: now }
  });
});

test("revalidateLicense: valid:false without a disabled status keeps the license unchanged (PRO never expires)", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: false, license_key: { status: "active" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("revalidateLicense: an 'expired' status alone does not revoke either", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: false, license_key: { status: "expired" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("revalidateLicense: disabled revokes even if the payload also says valid:false", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(200, { valid: false, license_key: { status: "disabled" } }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, {
    changed: true,
    license: { key: "k", instanceId: "i", status: "revoked", validatedAt: now }
  });
});

test("revalidateLicense: stale and a network error is a grace period (unchanged)", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(new Error("offline"));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("revalidateLicense: stale and HTTP 500 is a grace period (unchanged)", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(500, {}));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("revalidateLicense: stale and HTTP 429 rate limit is a grace period (unchanged)", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(429, { error: "Too Many Attempts." }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("revalidateLicense: stale and an error payload without a verdict is a grace period", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch(jsonResponse(400, { error: "Something went wrong" }));
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("activateLicense: HTTP 429 rate limit reports a network error, not an invalid key", async () => {
  const fetchImpl = createFakeFetch(jsonResponse(429, { activated: false, error: "Too Many Attempts." }));
  const result = await activateLicense("KEY", { fetchImpl });
  assert.equal(result.ok, false);
  assert.equal(result.error, "network");
});

test("revalidateLicense: stale and a non-JSON body is a grace period (unchanged)", async () => {
  const now = 2_000_000_000;
  const fetchImpl = createFakeFetch({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError("Unexpected token");
    }
  });
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 0 };
  const result = await revalidateLicense(license, { fetchImpl, now });
  assert.deepEqual(result, { changed: false, license });
});

test("storage helpers: saveLicense/loadLicense round-trip through a fake storage", async () => {
  const storage = createFakeStorage();
  const license = { key: "k", instanceId: "i", status: "active", validatedAt: 42 };
  await saveLicense(license, storage);
  assert.deepEqual(storage.data[LICENSE_KEY], license);
  const loaded = await loadLicense(storage);
  assert.deepEqual(loaded, license);
});

test("storage helpers: loadLicense returns null when nothing is stored", async () => {
  const storage = createFakeStorage();
  assert.equal(await loadLicense(storage), null);
});

test("storage helpers: loadLifetime reads the lifetime counter, defaulting to 0", async () => {
  const storage = createFakeStorage({ [LIFETIME_KEY]: 7 });
  assert.equal(await loadLifetime(storage), 7);
  const empty = createFakeStorage();
  assert.equal(await loadLifetime(empty), 0);
});

// Stand-in for an unavailable chrome.storage.sync (no Chrome account, sync
// off, etc.): every method throws, which inside an async helper becomes a
// rejection, exactly like a real storage area that failed.
function createThrowingStorage() {
  const unavailable = () => {
    throw new Error("sync unavailable");
  };
  return { get: unavailable, set: unavailable };
}

test("loadLifetimeMerged: takes the larger of local and sync", async () => {
  assert.equal(await loadLifetimeMerged(createFakeStorage({ [LIFETIME_KEY]: 50 }), createFakeStorage({ [LIFETIME_KEY]: 80 })), 80);
  assert.equal(await loadLifetimeMerged(createFakeStorage({ [LIFETIME_KEY]: 80 }), createFakeStorage({ [LIFETIME_KEY]: 50 })), 80);
});

test("loadLifetimeMerged: a missing/invalid sync value counts as 0", async () => {
  assert.equal(await loadLifetimeMerged(createFakeStorage({ [LIFETIME_KEY]: 12 }), createFakeStorage()), 12);
});

test("loadLifetimeMerged: a throwing sync degrades to local alone", async () => {
  assert.equal(await loadLifetimeMerged(createFakeStorage({ [LIFETIME_KEY]: 30 }), createThrowingStorage()), 30);
});

test("loadLicenseMerged: an active local license wins without touching sync", async () => {
  const local = createFakeStorage({ [LICENSE_KEY]: { key: "L", status: "active" } });
  const sync = createFakeStorage({ [LICENSE_KEY]: { key: "S", status: "revoked" } });
  const result = await loadLicenseMerged(local, sync);
  assert.deepEqual(result, { key: "L", status: "active" });
  assert.deepEqual(local.data[LICENSE_KEY], { key: "L", status: "active" });
});

test("loadLicenseMerged: an active sync license is adopted and written back to local", async () => {
  const local = createFakeStorage();
  const sync = createFakeStorage({ [LICENSE_KEY]: { key: "S", status: "active" } });
  const result = await loadLicenseMerged(local, sync);
  assert.deepEqual(result, { key: "S", status: "active" });
  assert.deepEqual(local.data[LICENSE_KEY], { key: "S", status: "active" });
});

test("loadLicenseMerged: neither side active returns the local (possibly null) license and writes nothing back", async () => {
  const local = createFakeStorage({ [LICENSE_KEY]: { key: "L", status: "revoked" } });
  const sync = createFakeStorage({ [LICENSE_KEY]: { key: "S", status: "revoked" } });
  const result = await loadLicenseMerged(local, sync);
  assert.deepEqual(result, { key: "L", status: "revoked" });
});

test("loadLicenseMerged: a throwing sync degrades to the local license alone", async () => {
  const local = createFakeStorage({ [LICENSE_KEY]: { key: "L", status: "active" } });
  const result = await loadLicenseMerged(local, createThrowingStorage());
  assert.deepEqual(result, { key: "L", status: "active" });
});

test("saveLicenseEverywhere: writes to local and sync", async () => {
  const local = createFakeStorage();
  const sync = createFakeStorage();
  const license = { key: "k", status: "active" };
  await saveLicenseEverywhere(license, local, sync);
  assert.deepEqual(local.data[LICENSE_KEY], license);
  assert.deepEqual(sync.data[LICENSE_KEY], license);
});

test("saveLicenseEverywhere: a failing sync is ignored, local still gets written", async () => {
  const local = createFakeStorage();
  const license = { key: "k", status: "active" };
  await saveLicenseEverywhere(license, local, createThrowingStorage());
  assert.deepEqual(local.data[LICENSE_KEY], license);
});
