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
  {
    name: "Coffee Mug",
    heightCm: 9,
    note: "Still fits inside her morning attitude.",
    emoji: "☕",
    funFact: "Jyoti could stack 16 mugs and still be taller!",
    comboGroup: "pocket-essentials",
  },
  {
    name: "Smartphone",
    heightCm: 15,
    note: "Vertical phone screen energy.",
    emoji: "📱",
    funFact: "That's 10 iPhones stacked end-to-end!",
    comboGroup: "pocket-essentials",
  },
  {
    name: "Door Handle",
    heightCm: 100,
    note: "Natural armrest territory.",
    emoji: "🚪",
    funFact: "Standard height worldwide — Jyoti hits it perfectly.",
    comboGroup: "everyday-reach",
  },
  {
    name: "Mini Fridge",
    heightCm: 150,
    note: "Suspiciously close to official height.",
    emoji: "🧊",
    funFact: "She IS the fridge. The snacks are inside her.",
    comboGroup: "kitchen-royalty",
  },
  {
    name: "Top Kitchen Shelf",
    heightCm: 210,
    note: "Requires a stool or dramatic sigh.",
    emoji: "🍽️",
    funFact: "Olympic high jump record is 245cm — she's 85% there!",
    comboGroup: "kitchen-royalty",
  },
  {
    name: "Basketball Hoop",
    heightCm: 305,
    note: "Needs a trampoline and 3 wishes.",
    emoji: "🏀",
    funFact: "Muggsy Bogues (160cm) played NBA. Height is a mindset.",
    comboGroup: "big-dreams",
  },
];

/** The one field note you start with. */
export const DEFAULT_UNLOCKED = ["Mini Fridge"];

/** Secret combo unlocks — when ALL objects in a group are unlocked. */
export const COMBO_UNLOCKS = {
  "pocket-essentials": {
    name: "Pocket Essentials",
    note: "Coffee + Phone = the ultimate pocket-sized survival kit. She's ready for anything.",
    emoji: "🎒",
  },
  "kitchen-royalty": {
    name: "Kitchen Royalty",
    note: "Fridge + Top Shelf = she owns the kitchen vertically. Bow down.",
    emoji: "👑",
  },
  "everyday-reach": {
    name: "Everyday Reach",
    note: "Door handles are no match. She navigates the world at arm's length.",
    emoji: "🤝",
  },
  "big-dreams": {
    name: "Big Dreams Club",
    note: "Basketball hoop unlocked. The only limit is the ceiling (and it's 305cm).",
    emoji: "⭐",
  },
};

export const MIN_HEIGHT = 90;
export const MAX_HEIGHT = 350;
