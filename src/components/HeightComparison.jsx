import React, { useEffect, useState } from "react";
import { Target, Sparkles } from "lucide-react";
import { playClick } from "../utils/sound";
import { getClassification, getClassificationLabel } from "../utils/scoring";
import { SCORE_KEYS } from "../utils/storage";
import { usePersistentState } from "../hooks/usePersistentState";

/**
 * Height Comparison Interactive
 * Compare Jyoti's height proportionally against everyday objects.
 *
 * `INITIAL_OBJECTS` is pure data — unlock progress lives in its own persisted
 * list of names (see `unlockedNames`) so the catalogue can change without
 * carrying UI state around with it.
 */
const PRESETS = [
  { label: "Pocket Edition (150 cm)", value: 150 },
  { label: "Heels Mode (162 cm)", value: 162 },
  { label: "Top Shelf (185 cm)", value: 185 },
];

const INITIAL_OBJECTS = [
  { name: "Coffee Mug", heightCm: 9, note: "Still fits inside her morning attitude." },
  { name: "Smartphone", heightCm: 15, note: "Vertical phone screen energy." },
  { name: "Door Handle", heightCm: 100, note: "Natural armrest territory." },
  { name: "Mini Fridge", heightCm: 150, note: "Suspiciously close to official height." },
  { name: "Top Kitchen Shelf", heightCm: 210, note: "Requires a stool or dramatic sigh." },
  { name: "Basketball Hoop", heightCm: 305, note: "Needs a trampoline and 3 wishes." },
];

// Field note you already start with.
const DEFAULT_UNLOCKED = ["Mini Fridge"];

const MIN_HEIGHT = 90;
const MAX_HEIGHT = 350;

function HeightComparison({ heightCm = 150, onHeightChange }) {
  const [unlockedNames, setUnlockedNames] = usePersistentState(
    SCORE_KEYS.unlockedObjects,
    DEFAULT_UNLOCKED
  );
  const [draft, setDraft] = useState(String(heightCm));
  const [showComparison, setShowComparison] = useState(true);
  const jyotiHeight = heightCm;

  const unlocked = new Set(unlockedNames);
  const objects = INITIAL_OBJECTS.map((obj) => ({
    ...obj,
    unlocked: unlocked.has(obj.name),
  }));

  // Keep the box in sync when the height is changed from outside (slider, presets).
  useEffect(() => {
    setDraft(String(heightCm));
  }, [heightCm]);

  const updateHeight = (val) => {
    const clamped = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, val));
    setDraft(String(clamped));
    onHeightChange?.(clamped);
  };

  // Clamp only on commit, so typing "172" is not cut to "40" after the first key.
  const commitHeight = () => {
    const val = parseInt(draft, 10);
    if (Number.isNaN(val)) setDraft(String(jyotiHeight));
    else updateHeight(val);
  };

  // Tapping an unlocked note locks it again, so the click sound always does
  // something and the counter stays truthful.
  const toggleObject = (name) => {
    playClick();
    setUnlockedNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const getComparisonClass = (obj) => {
    const diff = jyotiHeight - obj.heightCm;
    if (diff >= 0) return "taller";
    if (diff < -50) return "much-shorter";
    return "shorter";
  };

  const getRelationLabel = (obj) => {
    if (jyotiHeight >= obj.heightCm) {
      const ratio = (jyotiHeight / obj.heightCm).toFixed(1);
      return `${ratio}× ${obj.name}s`;
    }
    const diff = obj.heightCm - jyotiHeight;
    return `+${diff} cm away`;
  };

  const maxScale = Math.max(305, jyotiHeight);
  const rulerTicks = [0, 50, 100, 150, 200, 250, 300];

  // Shared with the certificate so both verdicts always agree.
  const classification = getClassificationLabel(jyotiHeight);

  return (
    <div className="height-comparison-section">
      <div className="height-comparison-header">
        <div>
          <h3>How Tall is Jyoti, Really?</h3>
          <p>Adjust her height in cm and tap objects below to unlock field notes:</p>
        </div>
        <button
          type="button"
          className="primary-btn small-btn"
          onClick={() => {
            playClick();
            setShowComparison((v) => !v);
          }}
        >
          {showComparison ? "Hide Verdict" : "Show Verdict"} <Sparkles size={12} />
        </button>
      </div>

      <div className="height-input-row">
        <input
          type="number"
          min={MIN_HEIGHT}
          max={MAX_HEIGHT}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitHeight}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              commitHeight();
              e.currentTarget.blur();
            }
          }}
          className="height-input"
          aria-label="Jyoti's height in cm"
        />
        <span className="height-unit">cm</span>
        <input
          type="range"
          min={MIN_HEIGHT}
          max={MAX_HEIGHT}
          value={jyotiHeight}
          onChange={(e) => updateHeight(Number(e.target.value))}
          className="height-slider"
          aria-label="Slide to adjust Jyoti's height"
        />
        <div className="height-presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              className={`height-preset-btn${jyotiHeight === preset.value ? " active" : ""}`}
              onClick={() => {
                playClick();
                updateHeight(preset.value);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="height-ruler">
        <div className="ruler-markers" aria-hidden="true">
          {rulerTicks.map((cm) => (
            <div key={cm} className="ruler-mark" style={{ left: `${(cm / maxScale) * 100}%` }}>
              <span className="ruler-label">{cm > 0 ? `${cm}cm` : "0"}</span>
            </div>
          ))}
        </div>

        <div className="comparison-bars">
          <div className="comparison-row jyoti-row">
            <div className="comparison-name">
              <span>Jyoti ✨</span>
              <small>{jyotiHeight} cm</small>
            </div>
            <div className="comparison-track">
              <div
                className="comparison-fill jyoti-fill"
                style={{ width: `${Math.min(100, (jyotiHeight / maxScale) * 100)}%` }}
              />
            </div>
            <span className="height-badge">SUBJECT</span>
          </div>

          {objects.map((obj) => {
            const cls = getComparisonClass(obj);
            return (
              <button
                key={obj.name}
                type="button"
                className="comparison-row"
                onClick={() => toggleObject(obj.name)}
                aria-pressed={obj.unlocked}
                aria-label={`${obj.unlocked ? "Lock" : "Unlock"} field note for ${obj.name}`}
              >
                <span className="comparison-name">
                  <span>{obj.name}</span>
                  <small>{obj.heightCm} cm</small>
                </span>
                <span className="comparison-track">
                  <span
                    className={`comparison-fill ${cls}`}
                    style={{ width: `${Math.min(100, (obj.heightCm / maxScale) * 100)}%` }}
                  />
                </span>
                <span className={`object-label ${cls}`}>{getRelationLabel(obj)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {showComparison && (
        <div className="height-results">
          <div>
            <strong>Jyoti:</strong> {jyotiHeight} cm
            <span className="height-badge">{getClassification(jyotiHeight)}</span>
          </div>
          <div>
            <strong>Verdict:</strong> At {jyotiHeight} cm, Jyoti is {classification}
          </div>
        </div>
      )}

      <div className="height-unlocked">
        <p>
          UNLOCKED FIELD NOTES: {objects.filter((o) => o.unlocked).length} OF {objects.length}
        </p>
        {objects.map(
          (obj, i) =>
            obj.unlocked && (
              <div key={obj.name + i} className="unlock-hint">
                <Target size={13} className="height-icon-accent" />
                <span>
                  <strong>
                    {obj.name} ({obj.heightCm} cm):
                  </strong>{" "}
                  {obj.note}
                </span>
              </div>
            )
        )}
      </div>
    </div>
  );
}

export default HeightComparison;
