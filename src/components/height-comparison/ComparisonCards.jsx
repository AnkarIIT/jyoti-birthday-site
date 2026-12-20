import { INITIAL_OBJECTS } from "../../data/comparisonObjects";
import ComparisonCard from "./ComparisonCard";

/**
 * List of comparison cards, shortest object first.
 *
 * Cards render visible immediately with a short staggered fade/slide-in
 * (CSS animation, delay capped by index). The previous IntersectionObserver
 * version left below-the-fold cards at opacity 0 while auto-opened ones
 * still took up space — a huge invisible gap in the middle of the section.
 */
function ComparisonCards({ heightCm, unlockedNames, onToggleUnlock, reducedMotion }) {
  const sortedObjects = [...INITIAL_OBJECTS].sort((a, b) => a.heightCm - b.heightCm);

  return (
    <div className="comparison-cards" role="list" aria-label="Height comparisons">
      {sortedObjects.map((obj, i) => (
        <div
          key={obj.name}
          role="listitem"
          className="card-wrapper"
          style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
        >
          <ComparisonCard
            obj={obj}
            heightCm={heightCm}
            unlockedNames={unlockedNames}
            onToggleUnlock={onToggleUnlock}
            reducedMotion={reducedMotion}
          />
        </div>
      ))}
    </div>
  );
}

export default ComparisonCards;
