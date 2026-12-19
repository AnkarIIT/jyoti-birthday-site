/**
 * Jyoti's growth timeline — from birth to "dream height".
 * Used by GrowthTimeline component for the interactive scrubber.
 */

export const GROWTH_MILESTONES = [
  { height: 50, age: "birth", label: "Born pocket-sized", highlight: false },
  { height: 75, age: "1 yr", label: "First steps", highlight: false },
  { height: 100, age: "3 yrs", label: "Preschooler", highlight: false },
  { height: 130, age: "8 yrs", label: "School days", highlight: false },
  { height: 150, age: "TODAY", label: "Current height!", highlight: true },
  { height: 162, age: "Heels", label: "Heels mode", highlight: false },
  { height: 185, age: "Dream", label: "Top shelf reach", highlight: false },
];

/** Returns the milestone closest to a given height. */
export function getNearestMilestone(heightCm) {
  return GROWTH_MILESTONES.reduce((prev, curr) =>
    Math.abs(curr.height - heightCm) < Math.abs(prev.height - heightCm) ? curr : prev
  );
}

/** Returns milestones up to and including the given height. */
export function getMilestonesUpTo(heightCm) {
  return GROWTH_MILESTONES.filter((m) => m.height <= heightCm);
}