import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  SCHEMA_VERSION,
  SCORE_KEYS,
  STORAGE_VERSION_KEY,
  loadJSON,
  loadNumber,
  migrateStorage,
  saveJSON,
  saveNumber,
} from "./storage.js";

/** Minimal in-memory localStorage so these tests run under plain node. */
function installStorage() {
  const map = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    },
  };
  return map;
}

/** Simulates a browser where localStorage throws (private mode / quota). */
function installBlockedStorage() {
  globalThis.window = {
    localStorage: {
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new Error("denied");
      },
    },
  };
}

beforeEach(() => {
  installStorage();
});

test("numbers round-trip", () => {
  assert.equal(loadNumber("a", 7), 7);
  saveNumber("a", 42);
  assert.equal(loadNumber("a", 7), 42);
});

test("corrupt and non-finite values fall back instead of throwing", () => {
  saveNumber("a", "not-a-number");
  assert.equal(loadNumber("a", 5), 5);
  globalThis.window.localStorage.setItem("a", "Infinity");
  assert.equal(loadNumber("a", 5), 5);
});

test("JSON round-trips objects", () => {
  assert.deepEqual(loadJSON("j", { x: 1 }), { x: 1 });
  saveJSON("j", { score: 300, popped: 12 });
  assert.deepEqual(loadJSON("j", null), { score: 300, popped: 12 });
});

test("corrupt JSON returns the fallback", () => {
  globalThis.window.localStorage.setItem("j", "{oops");
  assert.deepEqual(loadJSON("j", { safe: true }), { safe: true });
  globalThis.window.localStorage.setItem("j", "null");
  assert.deepEqual(loadJSON("j", { safe: true }), { safe: true });
});

test("blocked storage never throws", () => {
  installBlockedStorage();
  assert.equal(loadNumber("a", 9), 9);
  assert.deepEqual(loadJSON("j", { d: 1 }), { d: 1 });
  assert.equal(saveNumber("a", 1), false);
  assert.equal(saveJSON("j", { a: 1 }), false);
});

test("every score key is a distinct namespaced string", () => {
  const keys = Object.values(SCORE_KEYS);
  assert.ok(keys.every((k) => typeof k === "string" && k.startsWith("jyoti-")));
  assert.equal(new Set(keys).size, keys.length, "duplicate storage key");
});

test("migrateStorage is idempotent and stamps the schema version", () => {
  assert.equal(loadNumber(STORAGE_VERSION_KEY, 0), 0);
  migrateStorage();
  assert.equal(loadNumber(STORAGE_VERSION_KEY, 0), SCHEMA_VERSION);
  // Running it again must not reset anything written in between.
  saveNumber(SCORE_KEYS.skyRiseScore, 320);
  migrateStorage();
  assert.equal(loadNumber(STORAGE_VERSION_KEY, 0), SCHEMA_VERSION);
  assert.equal(loadNumber(SCORE_KEYS.skyRiseScore, 0), 320);
});
