/** Pure scoring rules, kept out of the components so they can be tested. */

export function getClassification(heightCm) {
  if (heightCm >= 200) return "CERTIFIED SKY GIANT";
  if (heightCm >= 165) return "TOP-SHELF CHALLENGER";
  if (heightCm >= 145) return "POCKET-SIZED ICON";
  return "FUN-SIZED LEGEND";
}

export function comboMultiplier(combo) {
  return 1 + Math.floor(combo / 5) * 0.5;
}

export const FLOOR_PCT = 9;
export const MAX_JUMP_PCT = 78;
export const TOP_SHELF_PCT = 80;

export function jumpPeakPct(power) {
  return FLOOR_PCT + Math.max(0.12, power / 100) * MAX_JUMP_PCT;
}
