/** Pure scoring rules, kept out of the components so they can be tested. */

/**
 * Single source of truth for the height classification.
 *
 * Both the certificate canvas and the on-page verdict derive from this table,
 * so they can never disagree (previously HeightComparison re-implemented the
 * thresholds inline with a different cut-off for "giant").
 */
const CLASSIFICATION_TIERS = [
  { min: 200, certificate: "CERTIFIED SKY GIANT", label: "giant mode activated!" },
  { min: 165, certificate: "TOP-SHELF CHALLENGER", label: "top-shelf ready!" },
  // Jyoti's real height (160 cm / 5'3") lands in this tier by design.
  { min: 156, certificate: "TRAVEL-SIZE SUPERSTAR", label: "travel-size superstar!" },
  { min: 145, certificate: "POCKET-SIZED ICON", label: "pocket-sized perfection!" },
  { min: -Infinity, certificate: "FUN-SIZED LEGEND", label: "fun-sized legend!" },
];

function tierFor(heightCm) {
  const height = Number(heightCm);
  const safeHeight = Number.isFinite(height) ? height : 0;
  return CLASSIFICATION_TIERS.find((tier) => safeHeight >= tier.min);
}

/** Formal wording printed on the generated certificate. */
export function getClassification(heightCm) {
  return tierFor(heightCm).certificate;
}

/** Casual wording shown in the Height Analysis verdict. */
export function getClassificationLabel(heightCm) {
  return tierFor(heightCm).label;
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
