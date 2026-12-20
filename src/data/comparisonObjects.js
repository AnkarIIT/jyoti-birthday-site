/**
 * Height Investigation data — the one true height and what she out-measures.
 *
 * 5'3" = 160.02 cm, so Jyoti is officially 160 cm. Everything in the section
 * (ruler, verdict, certificate) derives from REAL_HEIGHT_CM so the joke and
 * the "verified height" on the certificate can never drift apart again.
 */

export const REAL_HEIGHT_CM = 160;
export const REAL_HEIGHT_LABEL = "5′3″";

export const COMPARISON_OBJECTS = [
  { name: "Coffee Mug", heightCm: 9, note: "She could stack ~18 mugs and still be taller." },
  { name: "Smartphone", heightCm: 15, note: "That's about 10 phones stacked end-to-end." },
  { name: "Door Handle", heightCm: 100, note: "60 cm below her — natural armrest territory." },
  { name: "Mini Fridge", heightCm: 150, note: "10 cm shorter than Jyoti. She IS the fridge's boss." },
  { name: "Top Kitchen Shelf", heightCm: 210, note: "50 cm out of reach. Stool or dramatic sigh required." },
  {
    name: "Basketball Hoop",
    heightCm: 305,
    note: "Muggsy Bogues was 5′3″ (160 cm) too and played in the NBA. Height is a mindset.",
  },
];
