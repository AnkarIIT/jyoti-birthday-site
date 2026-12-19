import { useCallback, useEffect, useMemo, useState } from "react";
import { Target, Lock, Unlock, Sparkles, Crown } from "lucide-react";
import { playClick, playChime } from "../../utils/sound";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { INITIAL_OBJECTS, COMBO_UNLOCKS } from "../../data/comparisonObjects";

/**
 * Unlock panel showing field notes, combo unlocks, and progress.
 */
function UnlockPanel({
  unlockedNames,
  onToggleUnlock,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const [activeCombo, setActiveCombo] = useState(null);
  const [showAll, setShowAll] = useState(false);

  // Compute unlocked objects with full data
  const unlockedObjects = useMemo(() => {
    const unlockedSet = new Set(unlockedNames);
    return INITIAL_OBJECTS.filter((obj) => unlockedSet.has(obj.name));
  }, [unlockedNames]);

  // Compute combo unlocks
  const combos = useMemo(() => {
    const unlockedSet = new Set(unlockedNames);
    return Object.entries(COMBO_UNLOCKS).map(([key, combo]) => {
      const groupObjects = INITIAL_OBJECTS.filter((o) => o.comboGroup === key);
      const allUnlocked = groupObjects.every((o) => unlockedSet.has(o.name));
      const count = groupObjects.filter((o) => unlockedSet.has(o.name)).length;
      return { key, ...combo, allUnlocked, progress: count, total: groupObjects.length, objects: groupObjects };
    });
  }, [unlockedNames]);

  const completedCombos = combos.filter((c) => c.allUnlocked).length;
  const totalCombos = combos.length;
  const unlockedCount = unlockedNames.length;
  const totalObjects = INITIAL_OBJECTS.length;

  // Auto-reveal newly completed combos
  useEffect(() => {
    const newlyCompleted = combos.find((c) => c.allUnlocked && !c.wasShown);
    if (newlyCompleted && !isReduced) {
      playChime();
      setActiveCombo(newlyCompleted.key);
      // Mark as shown by adding to a ref or localStorage
      setTimeout(() => setActiveCombo(null), 5000);
    }
  }, [combos, isReduced]);

  const handleComboClick = useCallback((key) => {
    setActiveCombo(key === activeCombo ? null : key);
    playClick();
  }, [activeCombo]);

  const handleNoteClick = useCallback((name) => {
    playClick();
    onToggleUnlock(name);
  }, [onToggleUnlock]);

  return (
    <div className="unlock-panel">
      <div className="panel-header">
        <h4>
          <Target size={16} aria-hidden="true" />
          UNLOCKED FIELD NOTES
        </h4>
        <div className="progress-ring-wrap">
          <svg className="progress-ring" viewBox="0 0 60 60" aria-hidden="true">
            <circle
              className="progress-ring-bg"
              cx="30"
              cy="30"
              r="26"
              fill="none"
              stroke="#f3e5e9"
              strokeWidth="4"
            />
            <circle
              className="progress-ring-fill"
              cx="30"
              cy="30"
              r="26"
              fill="none"
              stroke="var(--pink)"
              strokeWidth="4"
              strokeDasharray={2 * Math.PI * 26}
              strokeDashoffset={2 * Math.PI * 26 * (1 - unlockedCount / totalObjects)}
              style={{
                transition: isReduced ? "none" : "stroke-dashoffset 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)",
                transform: "rotate(-90deg)",
                transformOrigin: "center",
              }}
            />
          </svg>
          <span className="progress-text">{unlockedCount} / {totalObjects}</span>
        </div>
      </div>

      {/* Combo unlocks */}
      <div className="combos-section">
        <h5>SECRET COMBOS <span className="combo-progress">{completedCombos} / {totalCombos}</span></h5>
        <div className="combo-grid">
          {combos.map((combo) => (
            <article
              key={combo.key}
              className={`combo-card ${combo.allUnlocked ? "unlocked" : "locked"} ${activeCombo === combo.key ? "active" : ""}`}
              onClick={() => handleComboClick(combo.key)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleComboClick(combo.key);
                }
              }}
            >
              <div className="combo-header">
                <span className="combo-emoji" aria-hidden="true">{combo.emoji}</span>
                <div>
                  <strong>{combo.name}</strong>
                  <small>{combo.progress} / {combo.total} objects</small>
                </div>
                {combo.allUnlocked && <Crown size={16} className="combo-crown" aria-hidden="true" />}
              </div>

              <div className="combo-progress-bar">
                <div
                  className="combo-progress-fill"
                  style={{ width: `${(combo.progress / combo.total) * 100}%` }}
                  aria-hidden="true"
                />
              </div>

              {activeCombo === combo.key && (
                <div className="combo-detail">
                  <p>{combo.note}</p>
                  <div className="combo-objects">
                    {combo.objects.map((obj) => (
                      <span key={obj.name} className={`combo-obj ${unlockedNames.includes(obj.name) ? "unlocked" : ""}`}>
                        {obj.emoji} {obj.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      {/* Unlocked field notes */}
      <div className="notes-section">
        <h5>
          FIELD NOTES
          <button
            type="button"
            className="toggle-all"
            onClick={() => setShowAll(!showAll)}
            aria-expanded={showAll}
          >
            {showAll ? "Show less" : `Show all (${unlockedCount})`}
          </button>
        </h5>

        <div className="notes-grid">
          {(showAll ? unlockedObjects : unlockedObjects.slice(0, 3)).map((obj) => (
            <article key={obj.name} className="note-card" onClick={() => handleNoteClick(obj.name)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleNoteClick(obj.name); } }}>
              <span className="note-emoji" aria-hidden="true">{obj.emoji}</span>
              <div className="note-content">
                <div className="note-title-row">
                  <strong>{obj.name}</strong>
                  <small>{obj.heightCm} cm</small>
                </div>
                <p className="note-text">{obj.note}</p>
              </div>
              <Unlock size={16} className="note-unlock-icon" aria-hidden="true" />
            </article>
          ))}
        </div>

        {unlockedCount > 3 && !showAll && (
          <p className="notes-more">+{unlockedCount - 3} more notes...</p>
        )}
      </div>

      {/* Locked preview */}
      <div className="locked-preview">
        <h5>LOCKED NOTES</h5>
        <div className="locked-grid">
          {INITIAL_OBJECTS.filter((o) => !unlockedNames.includes(o.name)).map((obj) => (
            <button
              key={obj.name}
              type="button"
              className="locked-card"
              onClick={() => handleNoteClick(obj.name)}
              aria-label={`Unlock ${obj.name} field note`}
            >
              <Lock size={18} className="locked-icon" aria-hidden="true" />
              <span className="locked-name">{obj.name}</span>
              <small className="locked-height">{obj.heightCm}cm</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default UnlockPanel;