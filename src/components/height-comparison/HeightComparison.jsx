import { useCallback, useEffect, useState } from "react";
import { usePersistentState } from "../../hooks/usePersistentState";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { SCORE_KEYS } from "../../utils/storage";
import { DEFAULT_UNLOCKED, INITIAL_OBJECTS, MIN_HEIGHT, MAX_HEIGHT } from "../../data/comparisonObjects";
import HeightInputPanel from "./HeightInputPanel";
import GrowthTimeline from "./GrowthTimeline";
import AnimatedRuler from "./AnimatedRuler";
import ComparisonCards from "./ComparisonCards";
import UnlockPanel from "./UnlockPanel";
import VerdictDisplay from "./VerdictDisplay";
import ParticleSystem from "./ParticleSystem";

/**
 * Height Comparison — Main Container
 * Orchestrates all sub-components and manages shared state.
 */
function HeightComparison({ heightCm: initialHeight = 150, onHeightChange }) {
  const reducedMotion = useReducedMotion();

  // Persisted state
  const [unlockedNames, setUnlockedNames] = usePersistentState(
    SCORE_KEYS.unlockedObjects,
    DEFAULT_UNLOCKED
  );

  // Local UI state
  const [draftHeight, setDraftHeight] = useState(String(initialHeight));
  const [heightCm, setHeightCm] = useState(initialHeight);
  const [showVerdict, setShowVerdict] = useState(true);
  const [activeParticle, setActiveParticle] = useState(null);

  // Sync with parent
  useEffect(() => {
    setHeightCm(initialHeight);
    setDraftHeight(String(initialHeight));
  }, [initialHeight]);

  // Notify parent of height changes
  const handleHeightChange = useCallback(
    (val) => {
      const clamped = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, val));
      setHeightCm(clamped);
      setDraftHeight(String(clamped));
      onHeightChange?.(clamped);
    },
    [onHeightChange]
  );

  // Commit draft height (from input field)
  const handleCommitHeight = useCallback(() => {
    const val = parseInt(draftHeight, 10);
    if (Number.isNaN(val)) {
      setDraftHeight(String(heightCm));
    } else {
      handleHeightChange(val);
    }
  }, [draftHeight, heightCm, handleHeightChange]);

  // Toggle object unlock
  const handleToggleUnlock = useCallback((name) => {
    setUnlockedNames((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      return next;
    });
  }, [setUnlockedNames]);

  // Handle threshold cross from ruler
  const handleThresholdCross = useCallback((obj) => {
    // Trigger particle burst at object's position
    setActiveParticle({
      x: (obj.heightCm - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT),
      y: 0.3,
      color: "#ff6f9e",
      count: 15,
    });
    // Auto-clear after animation
    setTimeout(() => setActiveParticle(null), 1000);
  }, []);

  return (
    <div className="height-comparison-section">
      <div className="height-comparison-header">
        <div>
          <h3>How Tall is Jyoti, Really?</h3>
          <p>Drag the marker, scrub the timeline, or type a height. Tap objects to unlock field notes.</p>
        </div>
        <button
          type="button"
          className="primary-btn small-btn"
          onClick={() => { setShowVerdict((v) => !v); }}
        >
          {showVerdict ? "Hide Verdict" : "Show Verdict"} <span role="img" aria-hidden="true">✨</span>
        </button>
      </div>

      {/* Height Input Panel */}
      <HeightInputPanel
        heightCm={heightCm}
        draftHeight={draftHeight}
        onDraftChange={setDraftHeight}
        onCommitHeight={handleCommitHeight}
        onHeightChange={handleHeightChange}
        unlockedNames={unlockedNames}
        reducedMotion={reducedMotion}
      />

      {/* Growth Timeline */}
      <GrowthTimeline
        heightCm={heightCm}
        onHeightChange={handleHeightChange}
        unlockedNames={unlockedNames}
        reducedMotion={reducedMotion}
      />

      {/* Animated Ruler (Core Spectacle) */}
      <div className="animated-ruler-container">
        <AnimatedRuler
          heightCm={heightCm}
          onHeightChange={handleHeightChange}
          unlockedNames={unlockedNames}
          onThresholdCross={handleThresholdCross}
          reducedMotion={reducedMotion}
        />
        <ParticleSystem
          active={!!activeParticle}
          x={activeParticle?.x ?? 0}
          y={activeParticle?.y ?? 0}
          color={activeParticle?.color}
          count={activeParticle?.count ?? 12}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Comparison Cards */}
      <ComparisonCards
        heightCm={heightCm}
        unlockedNames={unlockedNames}
        onToggleUnlock={handleToggleUnlock}
        onHeightChange={handleHeightChange}
        reducedMotion={reducedMotion}
      />

      {/* Unlock Panel */}
      <UnlockPanel
        heightCm={heightCm}
        unlockedNames={unlockedNames}
        onToggleUnlock={handleToggleUnlock}
        reducedMotion={reducedMotion}
      />

      {/* Verdict Display */}
      {showVerdict && (
        <VerdictDisplay
          heightCm={heightCm}
          unlockedNames={unlockedNames}
          reducedMotion={reducedMotion}
        />
      )}
    </div>
  );
}

export default HeightComparison;