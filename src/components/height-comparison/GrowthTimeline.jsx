import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { GROWTH_MILESTONES } from "../../data/growthMilestones";

/**
 * Interactive growth timeline scrubber.
 * Shows Jyoti's height journey from birth to "dream height".
 */
function GrowthTimeline({
  heightCm,
  onHeightChange,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const rafRef = useRef(null);
  const isScrubbingRef = useRef(false);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const velocityRef = useRef(0);
  const [playing, setPlaying] = useState(false);

  const maxHeight = Math.max(...GROWTH_MILESTONES.map((m) => m.height));
  const minHeight = Math.min(...GROWTH_MILESTONES.map((m) => m.height));

  // Sync progress from height
  const heightToProgress = useCallback(
    (h) => (h - minHeight) / (maxHeight - minHeight),
    [minHeight, maxHeight]
  );

  const progressToHeight = useCallback(
    (p) => Math.round(minHeight + p * (maxHeight - minHeight)),
    [minHeight, maxHeight]
  );

  useEffect(() => {
    if (!isScrubbingRef.current) {
      targetProgressRef.current = heightToProgress(heightCm);
    }
  }, [heightCm, heightToProgress]);

  // Animation loop for spring + auto-play
  useEffect(() => {
    if (isReduced) return;

    const animate = () => {
      // Spring towards target
      const diff = targetProgressRef.current - currentProgressRef.current;
      velocityRef.current = velocityRef.current * 0.8 + diff * 0.2;
      currentProgressRef.current += velocityRef.current;

      // Auto-play: advance target
      if (playing) {
        targetProgressRef.current = Math.min(1, targetProgressRef.current + 0.0015);
        if (targetProgressRef.current >= 1) {
          setPlaying(false);
        }
      }

      // Update scrubber position
      if (trackRef.current) {
        trackRef.current.style.setProperty("--progress", currentProgressRef.current);
      }

      // Notify parent of height change during auto-play
      if (playing || isScrubbingRef.current) {
        const h = progressToHeight(currentProgressRef.current);
        onHeightChange?.(h);
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, onHeightChange, progressToHeight, isReduced]);

  // Immediate sync for reduced motion
  useEffect(() => {
    if (!isReduced) return;
    currentProgressRef.current = targetProgressRef.current;
    if (trackRef.current) {
      trackRef.current.style.setProperty("--progress", currentProgressRef.current);
    }
  }, [targetProgressRef, isReduced]);

  // Scrubber drag handlers
  const handlePointerDown = useCallback((e) => {
    isScrubbingRef.current = true;
    setPlaying(false);
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    targetProgressRef.current = progress;
    onHeightChange?.(progressToHeight(progress));
  }, [onHeightChange, progressToHeight]);

  const handlePointerMove = useCallback((e) => {
    if (!isScrubbingRef.current) return;
    e.preventDefault();
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    targetProgressRef.current = progress;
    onHeightChange?.(progressToHeight(progress));
  }, [onHeightChange, progressToHeight]);

  const handlePointerUp = useCallback(() => {
    isScrubbingRef.current = false;
  }, []);

  useEffect(() => {
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  // Click on track to jump
  const handleTrackClick = useCallback(
    (e) => {
      if (isScrubbingRef.current) return;
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const progress = Math.max(0, Math.min(1, x / rect.width));
      targetProgressRef.current = progress;
      onHeightChange?.(progressToHeight(progress));
    },
    [onHeightChange, progressToHeight]
  );

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      let step = 1 / GROWTH_MILESTONES.length;
      if (e.shiftKey) step *= 3;
      if (e.key === "Home") {
        targetProgressRef.current = 0;
        onHeightChange?.(minHeight);
        return;
      }
      if (e.key === "End") {
        targetProgressRef.current = 1;
        onHeightChange?.(maxHeight);
        return;
      }
      if (e.key === "ArrowLeft") step = -step;
      const next = Math.max(0, Math.min(1, targetProgressRef.current + step));
      targetProgressRef.current = next;
      onHeightChange?.(progressToHeight(next));
    },
    [onHeightChange, progressToHeight, minHeight, maxHeight]
  );

  // Find current milestone for highlight
  const currentMilestone = GROWTH_MILESTONES.reduce((prev, curr) =>
    Math.abs(curr.height - heightCm) < Math.abs(prev.height - heightCm) ? curr : prev
  );

  return (
    <div
      className="growth-timeline"
      ref={containerRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="slider"
      aria-label="Jyoti's growth timeline"
      aria-valuemin={minHeight}
      aria-valuemax={maxHeight}
      aria-valuenow={heightCm}
      aria-orientation="horizontal"
    >
      <div className="timeline-header">
        <h4>JYOTI'S GROWTH CHART</h4>
        <div className="timeline-controls">
          <button
            type="button"
            className={`timeline-btn ${playing ? "playing" : ""}`}
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "Pause animation" : "Play growth animation"}
            aria-pressed={playing}
          >
            {playing ? "⏸" : "▶"} {playing ? "PAUSE" : "PLAY"}
          </button>
        </div>
      </div>

      <div className="timeline-track-wrap">
        <div
          ref={trackRef}
          className="timeline-track"
          onPointerDown={handlePointerDown}
          onClick={handleTrackClick}
          role="presentation"
        >
          {/* Progress fill */}
          <div className="timeline-progress" style={{ "--progress": currentProgressRef.current }} />

          {/* Milestone markers */}
          {GROWTH_MILESTONES.map((milestone) => {
            const progress = (milestone.height - minHeight) / (maxHeight - minHeight);
            const isReached = milestone.height <= heightCm;
            const isCurrent = milestone === currentMilestone;
            return (
              <button
                key={milestone.height}
                type="button"
                className={`milestone-marker ${isReached ? "reached" : ""} ${isCurrent ? "current" : ""}`}
                style={{ left: `${progress * 100}%` }}
                onClick={() => {
                  targetProgressRef.current = progress;
                  onHeightChange?.(milestone.height);
                }}
                aria-label={`${milestone.label} — ${milestone.height}cm at ${milestone.age}`}
                aria-current={isCurrent ? "step" : undefined}
                tabIndex={isCurrent ? 0 : -1}
              >
                <span className="milestone-emoji">{milestone.emoji}</span>
                <span className="milestone-height">{milestone.height}cm</span>
                <span className="milestone-age">{milestone.age}</span>
                {isReached && <span className="milestone-check">✓</span>}
              </button>
            );
          })}

          {/* Scrubber handle */}
          <div
            className="timeline-scrubber"
            style={{ left: `${currentProgressRef.current * 100}%` }}
            aria-hidden="true"
          >
            <div className="scrubber-handle" />
            <div className="scrubber-label">{heightCm}cm</div>
          </div>
        </div>

        {/* Milestone labels below track */}
        <div className="timeline-labels">
          {GROWTH_MILESTONES.map((milestone) => {
            const progress = (milestone.height - minHeight) / (maxHeight - minHeight);
            return (
              <div
                key={milestone.height}
                className="timeline-label"
                style={{ left: `${progress * 100}%` }}
              >
                {milestone.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Current milestone highlight */}
      <div className="current-milestone" aria-live="polite">
        <span className="milestone-emoji-large">{currentMilestone.emoji}</span>
        <div>
          <strong>{currentMilestone.label}</strong>
          <span>{currentMilestone.height}cm at {currentMilestone.age}</span>
        </div>
      </div>
    </div>
  );
}

export default GrowthTimeline;