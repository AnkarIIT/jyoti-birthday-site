import { useCallback, useEffect, useRef, useState } from "react";
import { Target, Lock, Unlock, Sparkles, Check } from "lucide-react";
import { playClick, playPop } from "../../utils/sound";
import { useReducedMotion } from "../../hooks/useReducedMotion";

/**
 * Expandable comparison card for a single object.
 * Closed: compact row with height, relation, lock toggle
 * Open: visual bar, relation text, field note, fun fact
 */
function ComparisonCard({
  obj,
  heightCm,
  unlockedNames,
  onToggleUnlock,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const cardRef = useRef(null);
  const contentRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [isNewlyUnlocked, setIsNewlyUnlocked] = useState(false);
  const rafRef = useRef(null);

  const unlocked = unlockedNames.includes(obj.name);
  const diff = heightCm - obj.heightCm;
  const isTaller = diff >= 0;
  const isMuchShorter = diff < -50;
  const ratio = isTaller ? (heightCm / obj.heightCm).toFixed(1) : null;
  const relationLabel = isTaller
    ? `${ratio}× ${obj.name}s`
    : `+${Math.abs(diff)} cm away`;
  const relationClass = isTaller ? "taller" : isMuchShorter ? "much-shorter" : "shorter";

  // Cards open on header tap (see handleHeaderClick) — no auto-open, so the
  // page doesn't start with several expanded cards pushing everything down.

  // Measure content height for smooth expand animation
  useEffect(() => {
    if (isOpen && contentRef.current) {
      const height = contentRef.current.scrollHeight;
      setContentHeight(height);
    } else {
      setContentHeight(0);
    }
  }, [isOpen, unlocked]);

  // Animate height
  useEffect(() => {
    if (isReduced) return;
    const el = cardRef.current;
    if (!el) return;

    const targetHeight = isOpen ? 80 + contentHeight : 80;
    let currentHeight = el.offsetHeight;

    const animate = () => {
      const diff = targetHeight - currentHeight;
      if (Math.abs(diff) < 0.5) {
        el.style.height = `${targetHeight}px`;
        return;
      }
      currentHeight += diff * 0.3;
      el.style.height = `${currentHeight}px`;
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, contentHeight, isReduced]);

  // Handle unlock toggle
  const handleToggle = useCallback(() => {
    playClick();
    const willUnlock = !unlocked;
    onToggleUnlock(obj.name);

    if (willUnlock) {
      playPop(1.2);
      setIsNewlyUnlocked(true);
      setIsOpen(true);
      setTimeout(() => setIsNewlyUnlocked(false), 2000);
    }
  }, [unlocked, obj.name, onToggleUnlock]);

  // Header tap toggles the open state; the lock button (stopPropagation)
  // toggles unlock without opening/closing.
  const handleHeaderClick = useCallback(() => {
    playClick();
    setIsOpen((v) => !v);
  }, []);

  // Keyboard: Enter/Space toggles open, arrows open/close
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleHeaderClick();
      }
      if (e.key === "ArrowDown" && !isOpen) {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === "ArrowUp" && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    },
    [isOpen, handleHeaderClick]
  );

  // Scroll into view when opening
  useEffect(() => {
    if (isOpen && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: isReduced ? "auto" : "smooth", block: "nearest" });
    }
  }, [isOpen, isReduced]);

  const fillWidth = Math.min(100, (obj.heightCm / Math.max(305, heightCm)) * 100);

  return (
    <article
      ref={cardRef}
      className={`comparison-card ${relationClass} ${isOpen ? "open" : ""} ${unlocked ? "unlocked" : ""} ${isNewlyUnlocked ? "newly-unlocked" : ""}`}
      style={{ height: isReduced ? (isOpen ? "auto" : 80) : undefined }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label={`${obj.name} comparison`}
      aria-expanded={isOpen}
    >
      <div className="card-header" onClick={handleHeaderClick}>
        <div className="card-main">
          <div className="card-title-row">
            <strong>{obj.name}</strong>
            <small>{obj.heightCm} cm</small>
          </div>
        </div>

        <div className="card-relation" aria-hidden="true">
          <span className={`relation-badge ${relationClass}`}>{relationLabel}</span>
        </div>

        <button
          type="button"
          className={`unlock-toggle ${unlocked ? "unlocked" : ""} ${isNewlyUnlocked ? "new" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            handleToggle();
          }}
          aria-pressed={unlocked}
          aria-label={unlocked ? `Lock ${obj.name} field note` : `Unlock ${obj.name} field note`}
        >
          {unlocked ? <Unlock size={18} /> : <Lock size={18} />}
          {isNewlyUnlocked && <span className="new-badge" aria-label="Newly unlocked">NEW</span>}
        </button>
      </div>

      <div className="card-content" ref={contentRef} style={{ maxHeight: isOpen ? contentHeight : 0 }}>
        <div className="card-inner">
          {/* Visual comparison bar */}
          <div className="card-visual-bar">
            <div className="card-bar-track">
              <div
                className={`card-bar-fill ${relationClass}`}
                style={{ width: `${fillWidth}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="card-bar-labels">
              <span>Jyoti: {heightCm}cm</span>
              <span>{obj.name}: {obj.heightCm}cm</span>
            </div>
          </div>

          {/* Field note */}
          <div className="card-note">
            <Target size={14} className="note-icon" aria-hidden="true" />
            <p>{obj.note}</p>
          </div>

          {/* Fun fact */}
          <div className="card-fun-fact">
            <Sparkles size={14} className="fact-icon" aria-hidden="true" />
            <p><strong>Did you know?</strong> {obj.funFact}</p>
          </div>

          {/* Unlock status */}
          <div className="card-unlock-status">
            <Check size={14} className="status-icon" aria-hidden="true" />
            <span>{unlocked ? "Field note unlocked" : "Tap lock to unlock field note"}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

export default ComparisonCard;