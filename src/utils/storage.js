/**
 * Safe localStorage helpers — fail silently on private/quota-restricted browsers.
 *
 * All reads/writes go through this module so the storage schema lives in one
 * place. `usePersistentState` (src/hooks) is the React-facing wrapper; call
 * these directly only for imperative writes (e.g. a game recording a high score).
 */

/** Bump when the shape of stored values changes; `migrateStorage` runs on load. */
export const SCHEMA_VERSION = 2;

export const STORAGE_VERSION_KEY = "jyoti-schema-version";

export const SCORE_KEYS = {
  skyRiseScore: "jyoti-skyrise-highscore",
  skyRiseCombo: "jyoti-skyrise-highcombo",
  skyRisePopped: "jyoti-skyrise-popped",
  jumpScore: "jyoti-jump-highscore",
  jumpStars: "jyoti-jump-highstars",
  muted: "jyoti-sound-muted",
  // v2: the old key held the invented 150 cm default (or slider jokes like
  // 205 cm). The verified height is now fixed at 160 cm, so start it fresh.
  heightCm: "jyoti-height-cm-v2",
  roastCount: "jyoti-roast-count",
};

function readRaw(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadNumber(key, fallback = 0) {
  const v = readRaw(key);
  if (v === null) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function saveNumber(key, value) {
  return writeRaw(key, String(value));
}

/** Reads JSON, returning `fallback` on missing/corrupt data or blocked storage. */
export function loadJSON(key, fallback) {
  const raw = readRaw(key);
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw);
    // We never persist null intentionally, so treat it like "no value".
    return parsed === null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    return writeRaw(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

/**
 * One-time schema upgrade. Kept tiny and idempotent: it only ever *adds*
 * keys, so running it on every load is cheap and never destroys progress.
 */
export function migrateStorage() {
  const seen = loadNumber(STORAGE_VERSION_KEY, 0);
  if (seen >= SCHEMA_VERSION) return;

  // v1 -> v2: "popped" count is now persisted so the certificate can show it
  // after a reload. Nothing to copy (the key simply starts at 0); we only
  // need to record that this schema is current so we stop re-running.
  writeRaw(STORAGE_VERSION_KEY, String(SCHEMA_VERSION));
}
