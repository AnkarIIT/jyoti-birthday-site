import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Star, Sparkles, Trophy, Timer, MousePointerClick, Rocket, Crown } from "lucide-react";
import { playPop, playChime, playClick } from "../utils/sound";
import { loadNumber, saveNumber, SCORE_KEYS } from "../utils/storage";
import { comboMultiplier } from "../utils/scoring";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useHighScore } from "../hooks/useHighScore";

/**
 * SKY RISE — Balloon Blitz
 * An interactive height-based game for phone + laptop.
 * Tap/click birthday balloons as they float up — combo pops multiply your score.
 */
const DURATION = 30;
const HS_KEY = SCORE_KEYS.skyRiseScore;
const HS_POPS_KEY = SCORE_KEYS.skyRiseCombo;

let idCounter = 0;

const BALLOON_TYPES = [
  { type: "normal", weight: 60, points: 10, label: "Regular balloon" },
  { type: "baby", weight: 25, points: 20, label: "Baby balloon" },
  { type: "rainbow", weight: 15, points: 30, label: "Rainbow balloon" },
];

function pickBalloonType() {
  const roll = Math.random() * 100;
  let acc = 0;
  for (const t of BALLOON_TYPES) {
    acc += t.weight;
    if (roll < acc) return t;
  }
  return BALLOON_TYPES[0];
}

function SkyRise({ onGameEnd }) {
  const [phase, setPhase] = useState("ready"); // ready | playing | done
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [popped, setPopped] = useState(0);
  const [balloons, setBalloons] = useState([]);
  const [pops, setPops] = useState([]);

  const reducedMotion = useReducedMotion();
  const scoreRecord = useHighScore(HS_KEY);
  const comboRecord = useHighScore(HS_POPS_KEY);
  const { record: recordScore, reset: resetScoreFlag } = scoreRecord;
  const { record: recordCombo } = comboRecord;
  // Aliases so the markup below reads the same as before the hook existed.
  const { best: highScore, isNewBest } = scoreRecord;
  const { best: highCombo } = comboRecord;

  const lastPopAt = useRef(0);
  const rafRef = useRef(null);
  const spawnAccum = useRef(0);
  const lastFrame = useRef(0);
  const popTimers = useRef([]);
  const onGameEndRef = useRef(onGameEnd);
  const comboRef = useRef(0);
  const bestComboRef = useRef(0);
  // Mirrors of score/popped so the round-ending tick can capture the final
  // result directly instead of the "done" effect reading state from a stale
  // closure (it may only depend on `phase`).
  const scoreRef = useRef(0);
  const poppedRef = useRef(0);
  const finalResultRef = useRef(null);
  const deadlineRef = useRef(0);
  const hiddenAtRef = useRef(0);
  // Live balloon state, owned by the animation frame instead of React state.
  // The tick writes positions straight to the DOM, so a frame costs a handful
  // of style writes rather than a full re-render of the HUD, overlays and
  // legend. The `balloons` state below only records *which* balloons exist —
  // it changes on spawn, pop and expiry, never per frame.
  const balloonDataRef = useRef(new Map());
  const balloonNodeRef = useRef(new Map());

  const attachBalloon = useCallback((id, el) => {
    if (el) balloonNodeRef.current.set(id, el);
    else balloonNodeRef.current.delete(id);
  }, []);

  const clearBalloons = useCallback(() => {
    balloonDataRef.current.clear();
    balloonNodeRef.current.clear();
  }, []);

  useEffect(() => {
    onGameEndRef.current = onGameEnd;
  }, [onGameEnd]);

  // Cleanup pop timers on unmount
  useEffect(() => {
    return () => {
      popTimers.current.forEach((id) => clearTimeout(id));
      popTimers.current = [];
      clearBalloons();
    };
  }, [clearBalloons]);

  const startGame = () => {
    playClick();
    popTimers.current.forEach((id) => clearTimeout(id));
    popTimers.current = [];
    comboRef.current = 0;
    bestComboRef.current = 0;
    scoreRef.current = 0;
    poppedRef.current = 0;
    finalResultRef.current = null;
    deadlineRef.current = performance.now() + DURATION * 1000;
    hiddenAtRef.current = 0;
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setPopped(0);
    setTimeLeft(DURATION);
    setBalloons([]);
    setPops([]);
    clearBalloons();
    resetScoreFlag();
    spawnAccum.current = 0;
    setPhase("playing");
  };

  // Spawn + physics loop. The clock is a deadline (shifted while the tab is
  // hidden) so it cannot run out while the animation is paused.
  useEffect(() => {
    if (phase !== "playing") return;
    lastFrame.current = performance.now();

    const speed = reducedMotion ? 0.055 : 0.085;
    const spawnEvery = reducedMotion ? 0.95 : 0.62;

    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = performance.now();
      } else if (hiddenAtRef.current) {
        deadlineRef.current += performance.now() - hiddenAtRef.current;
        hiddenAtRef.current = 0;
        lastFrame.current = performance.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const tick = (now) => {
      const dt = Math.min((now - lastFrame.current) / 1000, 0.05);
      lastFrame.current = now;

      const remainingMs = deadlineRef.current - now;
      if (remainingMs <= 0) {
        // Capture the final result here, where the values are current, rather
        // than letting the "done" effect read possibly-stale state.
        finalResultRef.current = {
          score: scoreRef.current,
          popped: poppedRef.current,
          bestCombo: bestComboRef.current,
        };
        setTimeLeft(0);
        setPhase("done");
        return;
      }
      setTimeLeft(Math.ceil(remainingMs / 1000));

      spawnAccum.current += dt;
      if (spawnAccum.current >= spawnEvery) {
        spawnAccum.current = 0;
        const t = pickBalloonType();
        const balloon = {
          id: ++idCounter,
          x: 0.08 + Math.random() * 0.84,
          y: 1.12,
          wobble: Math.random() * Math.PI * 2,
          drift: (Math.random() - 0.5) * 0.12,
          type: t.type,
          points: t.points,
        };
        balloonDataRef.current.set(balloon.id, balloon);
        setBalloons((prev) => [...prev, balloon]);
      }

      // Advance every balloon and hand the new position straight to its DOM
      // node. The `balloons` state is untouched here, so a frame costs style
      // writes instead of re-rendering the whole game.
      const expired = [];
      for (const [id, b] of balloonDataRef.current) {
        b.y -= speed * dt;
        b.x = Math.max(0.06, Math.min(0.94, b.x + b.drift * dt));
        b.wobble += dt * 2.4;
        const node = balloonNodeRef.current.get(id);
        if (node) {
          node.style.left = `${b.x * 100}%`;
          node.style.top = `${b.y * 100}%`;
          node.style.transform = `translate(-50%, -50%) scale(${1 + Math.sin(b.wobble) * 0.06}) rotate(${Math.sin(b.wobble * 0.7) * 8}deg)`;
        }
        if (b.y <= -0.15) expired.push(id);
      }
      if (expired.length > 0) {
        const gone = new Set(expired);
        for (const id of expired) {
          balloonDataRef.current.delete(id);
          balloonNodeRef.current.delete(id);
        }
        setBalloons((prev) => prev.filter((b) => !gone.has(b.id)));
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, reducedMotion]);

  // Persist + report the result captured by the round-ending tick.
  useEffect(() => {
    if (phase !== "done") return;
    const final = finalResultRef.current;
    if (!final) return;
    playChime();

    recordScore(final.score);
    recordCombo(final.bestCombo);

    // Persist the best balloon count too, so the certificate can still render
    // "(N popped)" after a reload instead of silently dropping it.
    const bestPopped = Math.max(loadNumber(SCORE_KEYS.skyRisePopped), final.popped);
    saveNumber(SCORE_KEYS.skyRisePopped, bestPopped);

    onGameEndRef.current?.(final.score, final.popped);
  }, [phase, recordScore, recordCombo]);

  // Combo timeout — reset combo if 1.3s pass without a pop
  useEffect(() => {
    if (phase !== "playing" || combo === 0) return;
    const t = setInterval(() => {
      if (Date.now() - lastPopAt.current > 1300) {
        comboRef.current = 0;
        setCombo(0);
      }
    }, 200);
    return () => clearInterval(t);
  }, [phase, combo]);

  const popBalloon = (b, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (phase !== "playing") return;

    // The rendered balloon only carries its spawn position now; the frame loop
    // owns the live one, so the pop burst has to read it from there.
    const live = balloonDataRef.current.get(b.id) ?? b;

    lastPopAt.current = Date.now();
    const earned = Math.round(live.points * comboMultiplier(comboRef.current));
    const nextCombo = comboRef.current + 1;
    comboRef.current = nextCombo;

    setScore((s) => s + earned);
    scoreRef.current += earned;
    setCombo(nextCombo);
    if (nextCombo > bestComboRef.current) {
      bestComboRef.current = nextCombo;
      setBestCombo(nextCombo);
    }
    setPopped((p) => p + 1);
    poppedRef.current += 1;
    playPop(live.type === "rainbow" ? 1.35 : live.type === "baby" ? 0.85 : 1);

    balloonDataRef.current.delete(b.id);
    balloonNodeRef.current.delete(b.id);
    setBalloons((prev) => prev.filter((x) => x.id !== b.id));
    const popId = ++idCounter;
    setPops((prev) => [...prev, { id: popId, x: live.x, y: live.y, type: live.type }]);
    const timerId = setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== popId));
    }, 420);
    popTimers.current.push(timerId);
  };

  const finalMessage = () => {
    if (score >= 500) return "CERTIFIED GIANT OF THE SKY! 🏆";
    if (score >= 300) return "PHENOMENAL POP-ABILITY! ⭐";
    if (score >= 150) return "RISING STAR OF THE SKY! 🌟";
    return "EVERY GIANT STARTS WITH ONE POP! ♡";
  };

  return (
    <div className="hga-wrap">
      <div className="hga-header">
        <div className="hga-kicker">
          <Rocket size={14} /> SKY RISE
        </div>
        <h3>Balloon Blitz</h3>
        <p>Birthday balloons float past. Tap them mid-air — combos multiply your score!</p>
      </div>

      <div className="hga-arena-shell">
        <div className="hga-hud">
          <div className="hga-chip">
            <Star size={14} /> {score}
          </div>
          <div
            className={`hga-chip hga-timer ${timeLeft <= 5 && phase === "playing" ? "hga-urgent" : ""}`}
          >
            <Timer size={14} /> {timeLeft}s
          </div>
          <div className="hga-chip">
            <Sparkles size={14} /> x{combo}
          </div>
        </div>

        {/* role="group", not "application": the balloons are real buttons, so
            screen reader users reach them by tabbing and activating them. An
            application role would swallow their reading keys for no benefit. */}
        <div className="hga-arena" role="group" aria-label="Sky Rise balloon pop game">
          <div className="hga-cloud hga-cloud-1">☁</div>
          <div className="hga-cloud hga-cloud-2">☁</div>
          <div className="hga-cloud hga-cloud-3">☁</div>

          {phase === "playing" &&
            balloons.map((b) => (
              <button
                key={b.id}
                ref={(el) => attachBalloon(b.id, el)}
                className={`hga-balloon hga-${b.type}`}
                style={{
                  left: `${b.x * 100}%`,
                  top: `${b.y * 100}%`,
                  transform: `translate(-50%, -50%) scale(${1 + Math.sin(b.wobble) * 0.06}) rotate(${Math.sin(b.wobble * 0.7) * 8}deg)`,
                }}
                onClick={(e) => popBalloon(b, e)}
                type="button"
                aria-label={`${b.points} point balloon`}
              >
                <span className="hga-knot" />
                <span className="hga-string" />
              </button>
            ))}

          {pops.map((p) => (
            <div
              key={p.id}
              className={`hga-pop hga-pop-${p.type}`}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
            >
              💥
            </div>
          ))}

          {phase === "ready" && (
            <button
              type="button"
              className="hga-overlay hga-ready"
              onClick={startGame}
              aria-label="Start Sky Rise game"
            >
              <span className="hga-big-emoji">🎈</span>
              <strong>SKY RISE!</strong>
              <span className="hga-tagline">
                Tap the balloons before they escape the stratosphere.
              </span>
              {highScore > 0 && (
                <span className="hga-highscore">
                  <Crown size={15} /> HIGH SCORE: {highScore}
                </span>
              )}
              <span className="hga-start-hint">
                <MousePointerClick size={16} /> TAP TO LAUNCH
              </span>
            </button>
          )}

          {phase === "done" && (
            // role="status" is an implicit polite live region: the final
            // score is announced without the HUD needing to shout every point.
            <div className="hga-overlay hga-done" role="status">
              <Trophy size={44} />
              <strong>{finalMessage()}</strong>
              <div className="hga-final-stats">
                <span>{score} points</span>
                <span>{popped} popped</span>
                <span>best combo ×{bestCombo}</span>
              </div>
              {isNewBest && (
                <div className="hga-new-best">
                  <Crown size={16} /> NEW HIGH SCORE!
                </div>
              )}
              <button type="button" className="hga-again-btn" onClick={startGame}>
                PLAY AGAIN ⟳
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="hga-legend">
        <span>
          <i className="hga-dot hga-dot-normal" /> 10 pts
        </span>
        <span>
          <i className="hga-dot hga-dot-baby" /> 20 pts
        </span>
        <span>
          <i className="hga-dot hga-dot-rainbow" /> 30 pts
        </span>
        <span>
          <Sparkles size={12} /> 5+ combo = +50%
        </span>
        {highScore > 0 && (
          <span>
            <Crown size={12} /> Best: {highScore}
          </span>
        )}
        {highCombo > 0 && <span>Combo: x{highCombo}</span>}
      </div>
    </div>
  );
}

// Memoised: its only prop is a stable callback, so it does not re-render when
// the height slider (or anything else above it) updates.
export default memo(SkyRise);
