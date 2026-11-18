/**
 * Safe localStorage helpers — fail silently on private/quota-restricted browsers.
 */
export function loadNumber(key, fallback = 0) {
  try {
    const v = window.localStorage.getItem(key);
    return v ? Number(v) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch (e) {
    return false;
  }
}
