import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, Minus, Plus } from "lucide-react";
import { playClick, playPop } from "../../utils/sound";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { INITIAL_OBJECTS, PRESETS, MIN_HEIGHT, MAX_HEIGHT } from "../../data/comparisonObjects";

/**
 * Enhanced height input panel with number input, slider, presets, and live preview.
 */
function HeightInputPanel({
  heightCm,
  draftHeight,
  onDraftChange,
  onCommitHeight,
  onHeightChange,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const sliderRef = useRef(null);
  const lastCrossedRef = useRef(new Set());
  const [previewScale, setPreviewScale] = useState(1);

  // Live preview avatar scale
  useEffect(() => {
    const targetScale = 0.5 + (heightCm - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT) * 0.8;
    if (isReduced) {
      setPreviewScale(targetScale);
    } else {
      // Smooth spring to target
      let current = previewScale;
      const animate = () => {
        const diff = targetScale - current;
        if (Math.abs(diff) < 0.005) {
          setPreviewScale(targetScale);
          return;
        }
        current += diff * 0.15;
        setPreviewScale(current);
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }
  }, [heightCm, isReduced, previewScale]);

  // Threshold haptic feedback on slider. Seed the crossed set with the
  // heights already passed on mount so loading the page (or the first
  // render) never vibrates — Chrome also blocks vibrate before any tap.
  const seededRef = useRef(false);
  useEffect(() => {
    const sortedHeights = [...new Set([
      MIN_HEIGHT,
      MAX_HEIGHT,
      ...PRESETS.map((p) => p.value),
      ...INITIAL_OBJECTS.map((o) => o.heightCm),
    ])].sort((a, b) => a - b);

    if (!seededRef.current) {
      seededRef.current = true;
      for (const h of sortedHeights) {
        if (heightCm >= h) lastCrossedRef.current.add(h);
      }
      return;
    }

    for (const h of sortedHeights) {
      const crossed = heightCm >= h;
      const wasCrossed = lastCrossedRef.current.has(h);
      if (crossed && !wasCrossed) {
        lastCrossedRef.current.add(h);
        if (navigator.vibrate && !isReduced) {
          navigator.vibrate(10);
        }
      } else if (!crossed && wasCrossed) {
        lastCrossedRef.current.delete(h);
      }
    }
  }, [heightCm, isReduced]);

  const handleSliderChange = useCallback(
    (e) => {
      const val = Number(e.target.value);
      onDraftChange(String(val));
      onHeightChange?.(val);
    },
    [onDraftChange, onHeightChange]
  );

  const handleInputChange = useCallback(
    (e) => {
      onDraftChange(e.target.value);
    },
    [onDraftChange]
  );

  const handleInputBlur = useCallback(() => {
    onCommitHeight?.();
  }, [onCommitHeight]);

  const handleInputKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        onCommitHeight?.();
        e.currentTarget.blur();
      }
    },
    [onCommitHeight]
  );

  const handlePresetClick = useCallback(
    (val) => {
      playClick();
      onDraftChange(String(val));
      onHeightChange?.(val);
    },
    [onDraftChange, onHeightChange]
  );

  const handleStep = useCallback(
    (delta) => {
      const val = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, heightCm + delta));
      onDraftChange(String(val));
      onHeightChange?.(val);
      playPop(1 + delta * 0.01);
    },
    [heightCm, onDraftChange, onHeightChange]
  );

  const fillPercent = ((heightCm - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT)) * 100;

  return (
    <div className="height-input-panel">
      <div className="panel-header">
        <h4>SET JYOTI'S HEIGHT</h4>
        <div className="preview-avatar" style={{ transform: `scale(${previewScale})` }} aria-hidden="true">
          <span className="avatar-letter" aria-hidden="true">J</span>
          <span className="avatar-height">{heightCm}cm</span>
        </div>
      </div>

      <div className="input-row">
        {/* Decrement button */}
        <button
          type="button"
          className="step-btn"
          onClick={() => handleStep(-1)}
          onMouseDown={(e) => {
            e.preventDefault();
            const interval = setInterval(() => handleStep(-1), 100);
            e.currentTarget.onmouseup = () => clearInterval(interval);
            e.currentTarget.onmouseleave = () => clearInterval(interval);
          }}
          aria-label="Decrease height by 1cm"
        >
          <Minus size={18} />
        </button>

        {/* Number input */}
        <div className="input-wrapper">
          <input
            type="number"
            inputMode="numeric"
            enterKeyHint="done"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            value={draftHeight}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            className="height-input"
            aria-label="Jyoti's height in centimeters"
            aria-describedby="height-unit"
          />
          <span id="height-unit" className="height-unit">cm</span>
        </div>

        {/* Increment button */}
        <button
          type="button"
          className="step-btn"
          onClick={() => handleStep(1)}
          onMouseDown={(e) => {
            e.preventDefault();
            const interval = setInterval(() => handleStep(1), 100);
            e.currentTarget.onmouseup = () => clearInterval(interval);
            e.currentTarget.onmouseleave = () => clearInterval(interval);
          }}
          aria-label="Increase height by 1cm"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Range slider */}
      <div className="slider-wrapper">
        <input
          ref={sliderRef}
          type="range"
          min={MIN_HEIGHT}
          max={MAX_HEIGHT}
          value={heightCm}
          onChange={handleSliderChange}
          className="height-slider"
          aria-label="Slide to adjust Jyoti's height"
          aria-valuemin={MIN_HEIGHT}
          aria-valuemax={MAX_HEIGHT}
          aria-valuenow={heightCm}
        />
        <div className="slider-fill" style={{ width: `${fillPercent}%` }} aria-hidden="true" />
        <div className="slider-thumb" style={{ left: `${fillPercent}%` }} aria-hidden="true">
          <span className="thumb-value">{heightCm}</span>
        </div>
      </div>

      {/* Preset buttons */}
      <div className="presets" role="group" aria-label="Height presets">
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            className={`preset-btn ${heightCm === preset.value ? "active" : ""}`}
            onClick={() => handlePresetClick(preset.value)}
            aria-pressed={heightCm === preset.value}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default HeightInputPanel;