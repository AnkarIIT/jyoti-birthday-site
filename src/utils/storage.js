/**
 * Safe localStorage helpers — fail silently on private/quota-restricted browsers.
 */
export const SCORE_KEYS = {
  skyRiseScore: "jyoti-skyrise-highscore",
  skyRiseCombo: "jyoti-skyrise-highcombo",
  jumpScore: "jyoti-jump-highscore",
  jumpStars: "jyoti-jump-highstars",
  muted: "jyoti-sound-muted",
};

export function loadNumber(key, fallback = 0) {
  try {
    const v = window.localStorage.getItem(key);
    const n = Number(v);
    return v !== null && Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

export function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}
