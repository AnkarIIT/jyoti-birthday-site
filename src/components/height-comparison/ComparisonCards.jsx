import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import ComparisonCard from "./ComparisonCard";
import { INITIAL_OBJECTS } from "../../data/comparisonObjects";

/**
 * List of comparison cards with staggered entrance animations.
 */
function ComparisonCards({
  heightCm,
  unlockedNames,
  onToggleUnlock,
  onHeightChange,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const [visibleIndices, setVisibleIndices] = useState(new Set());
  const observerRef = useRef(null);
  const cardRefs = useRef([]);

  const sortedObjects = [...INITIAL_OBJECTS].sort((a, b) => a.heightCm - b.heightCm);

  // Intersection observer for staggered reveal
  useEffect(() => {
    if (isReduced) {
      setVisibleIndices(new Set(sortedObjects.map((_, i) => i)));
      return;
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = parseInt(entry.target.dataset.index, 10);
            setVisibleIndices((prev) => new Set([...prev, index]));
            observerRef.current?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "50px", threshold: 0.1 }
    );

    cardRefs.current.forEach((ref) => {
      if (ref) observerRef.current.observe(ref);
    });

    return () => observerRef.current?.disconnect();
  }, [sortedObjects, isReduced]);

  // Auto-open cards near current height
  useEffect(() => {
    // This is handled in individual ComparisonCard components
  }, [heightCm]);

  return (
    <div className="comparison-cards" role="list" aria-label="Height comparisons">
      {sortedObjects.map((obj, i) => {
        const isVisible = visibleIndices.has(i) || isReduced;
        return (
          <div
            key={obj.name}
            ref={(el) => (cardRefs.current[i] = el)}
            data-index={i}
            className={`card-wrapper ${isVisible ? "visible" : ""}`}
            role="listitem"
            style={{ opacity: isVisible ? 1 : 0, transform: isVisible ? "translateY(0)" : "translateY(20px)" }}
          >
            <ComparisonCard
              obj={obj}
              heightCm={heightCm}
              unlockedNames={unlockedNames}
              onToggleUnlock={onToggleUnlock}
              onHeightChange={onHeightChange}
              index={i}
              reducedMotion={reducedMotionProp}
            />
          </div>
        );
      })}
    </div>
  );
}

export default ComparisonCards;