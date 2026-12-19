import React, { memo, useEffect, useRef, useState } from "react";
import { Star, Sparkles, Zap, Trophy, Crown } from "lucide-react";
import { playBoing, playPop, playChime, playClick } from "../utils/sound";
import { SCORE_KEYS } from "../utils/storage";
import { FLOOR_PCT, TOP_SHELF_PCT, jumpPeakPct } from "../utils/scoring";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useHighScore } from "../hooks/useHighScore";

/**
 * "Reach the Top Shelf" physics-based jump game.
 * Hold button (or Space) to charge jump power, aim horizontally with pointer or arrow keys,
 * and release to leap toward the stars and the Top Shelf!
 */
const HS_KEY = SCORE_KEYS.jumpScore;
const STARS_KEY = SCORE_KEYS.jumpStars;

function createStars() {
  const starCount = 8;
  return Array.from({ length: starCount }, (_, i) => {
    const progress = i / (starCount - 1);
    return {
      id: i,
      // Arrange in a reachable zigzag column so both single-tap and aimed jumps feel fun
      x: 50 + Math.sin(i * 1.45) * 24,
      y: 22 + progress * 60,
      collected: false,
    };
  });
}

function HeightGame({ onComplete }) {
  const reducedMotion = useReducedMotion();
  const scoreRecord = useHighScore(HS_KEY);
  const starsRecord = useHighScore(STARS_KEY);
  const { record: recordScore, reset: resetScoreFlag } = scoreRecord;
  const { record: recordStars } = starsRecord;
  // Aliases so the markup below reads the same as before the hooks existed.
  const { best: highScore, isNewBest } = scoreRecord;
  const { best: highStars } = starsRecord;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [power, setPower] = useState(0);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(FLOOR_PCT);
  const [stars, setStars] = useState([]);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const arenaRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const powerRef = useRef(0);
  const posXRef = useRef(50);
  const scoreRef = useRef(0);
  const collectedRef = useRef(0);
  const starsRef = useRef([]);
  const chargeRafRef = useRef(null);
  const jumpRafRef = useRef(null);
  const lastDragYRef = useRef(0);
  const chargingRef = useRef(false);
  const jumpingRef = useRef(false);
  // Latest copies of the interaction handlers, so the long-lived window/arena
  // listeners below never bind a stale closure.
  const beginChargeRef = useRef(null);
  const releaseJumpRef = useRef(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Cancel active RAFs on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(chargeRafRef.current);
      cancelAnimationFrame(jumpRafRef.current);
    };
  }, []);

  const startRound = () => {
    playClick();
    cancelAnimationFrame(chargeRafRef.current);
    cancelAnimationFrame(jumpRafRef.current);
    chargingRef.current = false;
    jumpingRef.current = false;
    powerRef.current = 0;
    posXRef.current = 50;
    scoreRef.current = 0;
    collectedRef.current = 0;
    setPower(0);
    setPosX(50);
    setPosY(FLOOR_PCT);
    setScore(0);
    setCollected(0);
    const freshStars = createStars();
    starsRef.current = freshStars;
    setStars(freshStars);
    setIsCharging(false);
    setIsJumping(false);
    setGameOver(false);
    resetScoreFlag();
    setIsPlaying(true);
  };

  const collectStarsAt = (xPct, yPct) => {
    let gained = 0;
    const updated = starsRef.current.map((star) => {
      if (star.collected) return star;
      const dx = Math.abs(xPct - star.x);
      const dy = Math.abs(yPct - star.y);
      if (dx <= 13 && dy <= 11) {
        gained += 1;
        return { ...star, collected: true };
      }
      return star;
    });
    if (gained === 0) return;

    starsRef.current = updated;
    setStars(updated);
    collectedRef.current += gained;
    scoreRef.current += gained * 100;
    setCollected(collectedRef.current);
    setScore(scoreRef.current);
    playPop(1 + Math.random() * 0.35);
  };

  const finishJump = (reachedTopShelf) => {
    jumpingRef.current = false;
    setIsJumping(false);

    let finalScore = scoreRef.current;
    if (reachedTopShelf) {
      finalScore += 150;
      scoreRef.current = finalScore;
      setScore(finalScore);
    }

    const finalCollected = collectedRef.current;
    setIsPlaying(false);
    setGameOver(true);
    playChime();

    // `recordScore` / `recordStars` are stable for a given key, so calling them
    // from the animation frame that finishes the jump is safe.
    recordScore(finalScore);
    recordStars(finalCollected);

    onCompleteRef.current?.(finalScore, finalCollected);
  };

  const beginCharge = (clientY = 0) => {
    if (!isPlaying || gameOver || jumpingRef.current || chargingRef.current) return;
    chargingRef.current = true;
    setIsCharging(true);
    powerRef.current = 12;
    setPower(12);
    lastDragYRef.current = clientY;

    let last = performance.now();
    const tickCharge = (now) => {
      if (!chargingRef.current) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const next = Math.min(100, powerRef.current + dt * 88);
      powerRef.current = next;
      setPower(next);
      chargeRafRef.current = requestAnimationFrame(tickCharge);
    };
    chargeRafRef.current = requestAnimationFrame(tickCharge);
  };

  const releaseJump = () => {
    if (!chargingRef.current || gameOver || jumpingRef.current) return;
    chargingRef.current = false;
    cancelAnimationFrame(chargeRafRef.current);
    setIsCharging(false);

    const launchPower = Math.max(0.12, powerRef.current / 100);
    const peakPct = jumpPeakPct(powerRef.current);
    const reachedTopShelf = peakPct >= TOP_SHELF_PCT;
    powerRef.current = 0;
    setPower(0);
    playBoing();

    if (reducedMotion) {
      for (let step = FLOOR_PCT; step <= peakPct; step += 8) {
        collectStarsAt(posXRef.current, step);
      }
      setPosY(peakPct);
      finishJump(reachedTopShelf);
      return;
    }

    jumpingRef.current = true;
    setIsJumping(true);
    const upDuration = 520 + launchPower * 420;
    const downDuration = 380;
    const startTime = performance.now();

    const animateUp = (now) => {
      const progress = Math.min((now - startTime) / upDuration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentY = FLOOR_PCT + (peakPct - FLOOR_PCT) * easeOut;
      setPosY(currentY);
      collectStarsAt(posXRef.current, currentY);

      if (progress < 1) {
        jumpRafRef.current = requestAnimationFrame(animateUp);
      } else {
        const fallStart = performance.now();
        const animateDown = (fallNow) => {
          const fallProgress = Math.min((fallNow - fallStart) / downDuration, 1);
          const fallEase = fallProgress * fallProgress;
          const fallY = peakPct - (peakPct - FLOOR_PCT) * fallEase;
          setPosY(fallY);
          collectStarsAt(posXRef.current, fallY);

          if (fallProgress < 1) {
            jumpRafRef.current = requestAnimationFrame(animateDown);
          } else {
            setPosY(FLOOR_PCT);
            finishJump(reachedTopShelf);
          }
        };
        jumpRafRef.current = requestAnimationFrame(animateDown);
      }
    };
    jumpRafRef.current = requestAnimationFrame(animateUp);
  };

  const handlePointerMove = (e) => {
    if (arenaRef.current) {
      const rect = arenaRef.current.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * 100;
      const clampedX = Math.max(12, Math.min(88, relX));
      posXRef.current = clampedX;
      setPosX(clampedX);
    }

    if (chargingRef.current) {
      const deltaY = lastDragYRef.current - e.clientY;
      lastDragYRef.current = e.clientY;
      if (deltaY > 0) {
        const boosted = Math.min(100, powerRef.current + deltaY / 3);
        powerRef.current = boosted;
        setPower(boosted);
      }
    }
  };

  // Keep the handler refs current so the listeners registered below always
  // call the latest closure without needing to re-bind on every render.
  useEffect(() => {
    beginChargeRef.current = beginCharge;
    releaseJumpRef.current = releaseJump;
  });

  // Aim + release on window: the charge button captures the pointer on touch,
  // so listens here rather than on the arena. Pointer events never interfere
  // with page scrolling, so window scope is safe for them.
  useEffect(() => {
    if (!isPlaying || gameOver) return;
    const onPointerUp = () => {
      if (chargingRef.current) releaseJumpRef.current?.();
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
    // handlePointerMove only touches refs and setState, so re-binding on
    // [isPlaying, gameOver] is enough to stay correct.
  }, [isPlaying, gameOver]);

  // Keyboard controls are scoped to the arena element, NOT the window: a round
  // in progress must not hijack Arrow/Space scrolling for the whole page.
  // The arena takes focus when the round starts, so keys only reach it there.
  useEffect(() => {
    if (!isPlaying || gameOver) return;
    const arena = arenaRef.current;
    if (!arena) return;

    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        const next = Math.max(12, posXRef.current - 6);
        posXRef.current = next;
        setPosX(next);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        const next = Math.min(88, posXRef.current + 6);
        posXRef.current = next;
        setPosX(next);
      } else if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        beginChargeRef.current?.(0);
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === "Space" && chargingRef.current) {
        e.preventDefault();
        releaseJumpRef.current?.();
      }
    };

    arena.addEventListener("keydown", handleKeyDown);
    arena.addEventListener("keyup", handleKeyUp);
    return () => {
      arena.removeEventListener("keydown", handleKeyDown);
      arena.removeEventListener("keyup", handleKeyUp);
    };
  }, [isPlaying, gameOver]);

  // Move focus into the arena when a round begins so the scoped key handlers
  // above actually receive input (the start button unmounts and drops focus).
  useEffect(() => {
    if (!isPlaying || gameOver) return;
    const arena = arenaRef.current;
    if (!arena) return;
    const id = requestAnimationFrame(() => arena.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [isPlaying, gameOver]);

  if (gameOver) {
    return (
      <div className="height-game-over" role="status">
        <div className="over-score">
          <Star size={44} className="height-icon-accent" />
          <strong>{score >= 500 ? "Top Shelf Conquered!" : "Height Achieved!"}</strong>
          <div>
            {score} points · {collected}/8 golden stars
          </div>
          {isNewBest && (
            <div className="height-new-best">
              <Crown size={15} /> NEW HIGH SCORE!
            </div>
          )}
          <div className="height-best-line">
            <span>Best: {highScore} pts</span>
            <span>Best Stars: {highStars}/8</span>
          </div>
        </div>
        <button type="button" className="primary-btn" onClick={startRound}>
          Play Again <Sparkles size={16} />
        </button>
      </div>
    );
  }

  if (!isPlaying) {
    return (
      <button type="button" className="height-game-start" onClick={startRound}>
        {/* A <button> may only contain phrasing content, so these are spans.
            They are flex items of the button, which blockifies them — the
            layout is identical to the divs they replaced. */}
        <span className="game-instruct">
          <Trophy size={36} className="height-icon-accent" />
          <strong>Reach the Top Shelf!</strong>
          Hold the launch button (or Space) to charge your jump, slide/move to aim, and release to
          collect golden stars!
          {highScore > 0 && (
            <span className="height-best-line">
              <span>Best: {highScore} pts</span>
              <span>Best Stars: {highStars}/8</span>
            </span>
          )}
        </span>
        <span className="primary-btn">
          Start Jump Challenge <Sparkles size={16} />
        </span>
      </button>
    );
  }

  return (
    <div className="height-game-container">
      <div
        ref={arenaRef}
        className="height-game-bg"
        tabIndex={0}
        role="application"
        aria-label="Reach the Top Shelf jump game. Use left and right arrows to aim, hold Space to charge, release to jump."
      >
        {/* Top shelf goal */}
        <div className="height-top-shelf">
          <span>TOP SHELF (+150 BONUS) 🏆</span>
        </div>

        {/* Platform / floor */}
        <div className="height-platform">
          <div className="height-platform-line" />
        </div>

        {/* Stars */}
        <div className="height-stars">
          {stars.map((star) => (
            <div
              key={star.id}
              className={`height-star${star.collected ? " collected" : ""}`}
              style={{ left: `${star.x}%`, bottom: `${star.y}%` }}
              aria-hidden="true"
            >
              <Star size={20} fill="currentColor" />
            </div>
          ))}
        </div>

        {/* Jyoti character */}
        <div
          className={`height-jyoti${isCharging ? " is-charging" : ""}`}
          style={{ left: `${posX}%`, bottom: `${posY}%` }}
        >
          <div className="jyoti-silhouette">
            <div className="jyoti-hair">✦</div>
          </div>
        </div>
      </div>

      {/* Control hint & Score — polite announcements only when the state
          actually changes (charging / soaring), not on every point. */}
      <div className="height-game-hint" role="status">
        {isCharging
          ? "Keep holding... release to jump!"
          : isJumping
            ? "Soaring! Steer left/right!"
            : "Move to aim · Hold button to charge"}
      </div>

      <div className="height-score-panel">
        <span>Score: {score}</span>
        <span>
          Stars: {collected}/{stars.length || 8}
        </span>
      </div>

      {/* Charge power bar */}
      {isCharging && (
        <div className="height-power-charge">
          <div className="power-bar-fill" style={{ width: `${power}%` }} />
          <span className="power-text">
            {Math.round(power)}% power <Zap size={12} />
          </span>
        </div>
      )}

      {/* Charge button */}
      {!isJumping && (
        <button
          type="button"
          className={`height-charge-btn${isCharging ? " charging" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault();
            beginCharge(e.clientY);
          }}
        >
          {isCharging ? "RELEASE TO JUMP!" : "HOLD TO CHARGE"}
        </button>
      )}
    </div>
  );
}

export default memo(HeightGame);
