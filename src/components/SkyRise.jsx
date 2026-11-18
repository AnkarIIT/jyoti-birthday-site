import React, { useEffect, useRef, useState } from "react";
import { Star, Sparkles, Trophy, Timer, MousePointerClick, Rocket, Crown } from "lucide-react";
import { playPop, playChime, playClick } from "../utils/sound";

/**
 * SKY RISE — Balloon Blitz
 * An interactive height-based game for phone + laptop.
 * Tap/click birthday balloons as they float up — the higher they are,
 * the bigger the points. Combo pops multiply your score.
 */
const DURATION = 30;
const HS_KEY = "jyoti-skyrise-highscore";
const HS_POPS_KEY = "jyoti-skyrise-highcombo";

let idCounter = 0;

const BALLOON_TYPES = [
  { type: "normal", weight: 60, points: 10, label: "Regular balloon" },
  { type: "baby",   weight: 25, points: 20, label: "Baby balloon" },
  { type: "rainbow",weight: 15, points: 30, label: "Rainbow balloon" },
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

function loadNumber(key) {
  try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; }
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
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highScore, setHighScore] = useState(() => loadNumber(HS_KEY));
  const [highCombo, setHighCombo] = useState(() => loadNumber(HS_POPS_KEY));

  const lastPopAt = useRef(0);
  const rafRef = useRef(null);
  const spawnAccum = useRef(0);
  const lastFrame = useRef(0);

  // Respect reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const listener = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const startGame = () => {
    playClick();
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setPopped(0);
    setTimeLeft(DURATION);
    setBalloons([]);
    setPops([]);
    spawnAccum.current = 0;
    setPhase("playing");
  };

  // Spawn + physics loop
  useEffect(() => {
    if (phase !== "playing") return;
    lastFrame.current = performance.now();

    const speed = reducedMotion ? 0.055 : 0.085;      // fraction of arena per second
    const spawnEvery = reducedMotion ? 0.95 : 0.62;   // seconds between spawns

    const tick = (now) => {
      const dt = Math.min((now - lastFrame.current) / 1000, 0.05);
      lastFrame.current = now;

      // Spawn new balloons
      spawnAccum.current += dt;
      if (spawnAccum.current >= spawnEvery) {
        spawnAccum.current = 0;
        const t = pickBalloonType();
        setBalloons((prev) => [
          ...prev,
          {
            id: ++idCounter,
            x: 0.07 + Math.random() * 0.86,
            y: 1.12,          // start just below the arena
            wobble: Math.random() * Math.PI * 2,
            drift: (Math.random() - 0.5) * 0.12,
            type: t.type,
            points: t.points,
          },
        ]);
      }

      // Float upward
      setBalloons((prev) =>
        prev
          .map((b) => ({
            ...b,
            y: b.y - speed * dt,
            x: b.x + b.drift * dt,
            wobble: b.wobble + dt * 2.4,
          }))
          .filter((b) => b.y > -0.15)
      );

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          setPhase("done");
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      cancelAnimationFrame(rafRef.current);
      clearInterval(timer);
    };
  }, [phase, reducedMotion]);

  // Persist + report final result when phase flips to done
  useEffect(() => {
    if (phase !== "done") return;
    playChime();
    setHighScore((prevBest) => {
      const better = Math.max(prevBest, score);
      try { localStorage.setItem(HS_KEY, String(better)); } catch (e) { /* ignore */ }
      return better;
    });
    setHighCombo((prevBest) => {
      const better = Math.max(prevBest, bestCombo);
      try { localStorage.setItem(HS_POPS_KEY, String(better)); } catch (e) { /* ignore */ }
      return better;
    });
    // Report the real score up to the parent (drives certificate)
    onGameEnd?.(score, popped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Combo timeout — reset combo if 1.3s pass without a pop
  useEffect(() => {
    if (phase !== "playing" || combo === 0) return;
    const t = setInterval(() => {
      if (Date.now() - lastPopAt.current > 1300) setCombo(0);
    }, 200);
    return () => clearInterval(t);
  }, [phase, combo]);

  const popBalloon = (b, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (phase !== "playing") return;

    lastPopAt.current = Date.now();
    const multiplier = 1 + Math.floor(combo / 5) * 0.5;
    const earned = Math.round(b.points * multiplier);

    setScore((s) => s + earned);
    setCombo((c) => {
      const next = c + 1;
      setBestCombo((bc) => Math.max(bc, next));
      return next;
    });
    setPopped((p) => p + 1);
    playPop(b.type === "rainbow" ? 1.35 : b.type === "baby" ? 0.85 : 1);

    setBalloons((prev) => prev.filter((x) => x.id !== b.id));
    setPops((prev) => [...prev, { id: ++idCounter, x: b.x, y: b.y, type: b.type }]);
    setTimeout(() => setPops((prev) => prev.slice(1)), 420);
  };

  const finalMessage = () => {
    if (score >= 500) return "CERTIFIED GIANT OF THE SKY! 🏆";
    if (score >= 300) return "PHENOMENAL POP-ABILITY! ⭐";
    if (score >= 150) return "RISING STAR OF THE SKY! 🌟";
    return "EVERY GIANT STARTS WITH ONE POP! ♡";
  };

  const isNewBest = score > 0 && score >= highScore;

  return (
    <div className="hga-wrap">
      <div className="hga-header">
        <div className="hga-kicker"><Rocket size={14} /> SKY RISE</div>
        <h3>Balloon Blitz</h3>
        <p>Birthday balloons float past. Tap them mid-air — higher pops mean bigger points!</p>
      </div>

      <div className="hga-arena-shell">
        {/* HUD */}
        <div className="hga-hud">
          <div className="hga-chip"><Star size={14} /> {score}</div>
          <div className={`hga-chip hga-timer ${timeLeft <= 5 && phase === "playing" ? "hga-urgent" : ""}`}>
            <Timer size={14} /> {timeLeft}s
          </div>
          <div className="hga-chip"><Sparkles size={14} /> x{combo}</div>
        </div>

        {/* Game arena */}
        <div className="hga-arena" role="application" aria-label="Sky Rise balloon pop game">
          {/* Clouds */}
          <div className="hga-cloud hga-cloud-1">☁</div>
          <div className="hga-cloud hga-cloud-2">☁</div>
          <div className="hga-cloud hga-cloud-3">☁</div>

          {/* Balloons */}
          {phase === "playing" &&
            balloons.map((b) => (
              <button
                key={b.id}
                className={`hga-balloon hga-${b.type}`}
                style={{
                  left: `${b.x * 100}%`,
                  top: `${b.y * 100}%`,
                  transform: `translate(-50%, -50%) scale(${1 + Math.sin(b.wobble) * 0.06}) rotate(${Math.sin(b.wobble * 0.7) * 8}deg)`,
                }}
                onPointerDown={(e) => popBalloon(b, e)}
                aria-label={`${b.points} point balloon`}
              >
                <span className="hga-knot" />
                <span className="hga-string" />
              </button>
            ))}

          {/* Pop bursts */}
          {pops.map((p) => (
            <div key={p.id} className={`hga-pop hga-pop-${p.type}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
              💥
            </div>
          ))}

          {/* Ready overlay */}
          {phase === "ready" && (
            <button className="hga-overlay hga-ready" onClick={startGame} aria-label="Start Sky Rise game">
              <span className="hga-big-emoji">🎈</span>
              <strong>SKY RISE!</strong>
              <span className="hga-tagline">Tap the balloons before they escape the stratosphere.</span>
              {highScore > 0 && (
                <span className="hga-highscore"><Crown size={15} /> HIGH SCORE: {highScore}</span>
              )}
              <span className="hga-start-hint"><MousePointerClick size={16} /> TAP TO LAUNCH</span>
            </button>
          )}

          {/* Game over overlay */}
          {phase === "done" && (
            <div className="hga-overlay hga-done">
              <Trophy size={44} />
              <strong>{finalMessage()}</strong>
              <div className="hga-final-stats">
                <span>{score} points</span>
                <span>{popped} popped</span>
                <span>best combo ×{bestCombo}</span>
              </div>
              {isNewBest && (
                <div className="hga-new-best"><Crown size={16} /> NEW HIGH SCORE!</div>
              )}
              <button className="hga-again-btn" onClick={startGame}>PLAY AGAIN ⟳</button>
            </div>
          )}
        </div>
      </div>

      {/* Legend + saved stats */}
      <div className="hga-legend">
        <span><i className="hga-dot hga-dot-normal" /> 10 pts</span>
        <span><i className="hga-dot hga-dot-baby" /> 20 pts</span>
        <span><i className="hga-dot hga-dot-rainbow" /> 30 pts</span>
        <span><Sparkles size={12} /> 5+ combo = +50%</span>
        {highScore > 0 && <span><Crown size={12} /> Best: {highScore}</span>}
        {highCombo > 0 && <span>Combo: x{highCombo}</span>}
      </div>
    </div>
  );
}

export default SkyRise;