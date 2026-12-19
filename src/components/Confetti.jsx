import { useMemo } from "react";

const CONFETTI_COLORS = ["#ff6b9a", "#ffd166", "#9b8cff", "#72d6c2", "#ff9f68"];

/**
 * Full-viewport confetti burst. Purely decorative and pointer-transparent, so
 * it is hidden from assistive tech and never blocks a click underneath it.
 */
export default function Confetti({ active }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 75 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 0.8}s`,
        duration: `${2.4 + Math.random() * 2}s`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: `${Math.random() * 360}deg`,
      })),
    []
  );

  if (!active) return null;
  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <i
          key={p.id}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
            background: p.color,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
}
