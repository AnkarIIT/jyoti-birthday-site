/**
 * Catalogue data for the Height Analysis section.
 *
 * Kept separate from the component so the objects, their heights and their
 * field notes can be edited without reading any React code. Unlock progress is
 * NOT part of this data — it lives in persisted state keyed by `name`.
 */

export const PRESETS = [
  { label: "Pocket Edition (150 cm)", value: 150 },
  { label: "Heels Mode (162 cm)", value: 162 },
  { label: "Top Shelf (185 cm)", value: 185 },
];

export const INITIAL_OBJECTS = [
  { name: "Coffee Mug", heightCm: 9, note: "Still fits inside her morning attitude." },
  { name: "Smartphone", heightCm: 15, note: "Vertical phone screen energy." },
  { name: "Door Handle", heightCm: 100, note: "Natural armrest territory." },
  { name: "Mini Fridge", heightCm: 150, note: "Suspiciously close to official height." },
  { name: "Top Kitchen Shelf", heightCm: 210, note: "Requires a stool or dramatic sigh." },
  { name: "Basketball Hoop", heightCm: 305, note: "Needs a trampoline and 3 wishes." },
];

/** The one field note you start with. */
export const DEFAULT_UNLOCKED = ["Mini Fridge"];

export const MIN_HEIGHT = 90;
export const MAX_HEIGHT = 350;
