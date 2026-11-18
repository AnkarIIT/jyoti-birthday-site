import React, { useEffect, useRef, useState } from "react";
import { Star, Sparkles, Target, Zap, Trophy } from "lucide-react";
import { playBoing, playPop, playChime } from "../utils/sound";
import { loadNumber, saveNumber } from "../utils/storage";

/**
 * "Reach the Top Shelf" physics-based jump game
 * Click/hold to charge power, release to jump and collect stars
 */
const HS_KEY = "jyoti-jump-highscore";
const STARS_KEY = "jyoti-jump-highstars";

function HeightGame({ onComplete }) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [power, setPower] = useState(0);
  const [position, setPosition] = useState(0);
  const [stars, setStars] = useState([]);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [highScore, setHighScore] = useState(() => loadNumber(HS_KEY));
  const [highStars, setHighStars] = useState(() => loadNumber(STARS_KEY));

  const lastMouseY = useRef(0);
  const onCompleteRef = useRef(onComplete);
  const scoreRef = useRef(0);
  const collectedRef = useRef(0);

  // Keep refs in sync
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { collectedRef.current = collected; }, [collected]);

  // Reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Initialize stars when game starts
  useEffect(() => {
    if (!isPlaying) return;
    const starCount = 8;
    const starsArray = Array.from({ length: starCount }, (_, i) => ({
      id: i,
      x: (i / starCount) * 90 + 5,
      y: 30 + Math.random() * 45,
      collected: false,
    }));
    setStars(starsArray);
  }, [isPlaying]);

  // Charge power on mouse/touch down
  const handleMouseDown = (e) => {
    if (gameOver) return;
    setIsCharging(true);
    setPower(0);
    const y = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    lastMouseY.current = y;
  };

  // Update power based on vertical mouse movement
  const handleMouseMove = (e) => {
    if (!isCharging || gameOver) return;
    const y = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    const delta = lastMouseY.current - y; // up = positive = more power
    lastMouseY.current = y;
    setPower(prev => Math.max(0, Math.min(100, prev + delta / 3)));
  };

  // Release to launch jump
  const handleMouseUp = () => {
    if (!isCharging || gameOver) return;
    setIsCharging(false);
    playBoing();

    const launchPower = power / 100;
    const maxHeight = 120 + launchPower * 400;
    const duration = 1200 - launchPower * 600;

    setPower(0);
    setPosition(0);

    if (reducedMotion) {
      // Instant land, still collect stars along the peak
      setPosition(maxHeight);
      collectStarsAt(maxHeight);
      finishJump();
      return;
    }

    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const currentY = maxHeight * easeOutCubic;
      setPosition(currentY);
      collectStarsAt(currentY);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Fall back down quickly
        const fallStart = Date.now();
        const fallDuration = 300;
        const fallAnimate = () => {
          const fallElapsed = Date.now() - fallStart;
          const fallProgress = Math.min(fallElapsed / fallDuration, 1);
          const fallEase = fallProgress * fallProgress;
          setPosition(maxHeight * (1 - fallEase));
          if (fallProgress < 1) {
            requestAnimationFrame(fallAnimate);
          } else {
            setPosition(0);
            finishJump();
          }
        };
        requestAnimationFrame(fallAnimate);
      }
    };
    requestAnimationFrame(animate);
  };

  // Collect stars near a given height
  const collectStarsAt = (height) => {
    setStars(prevStars => {
      let newCollected = 0;
      let newScore = 0;
      const updated = prevStars.map(star => {
        if (star.collected) return star;
        if (Math.abs(height - star.y * 5) < 25) {
          newCollected += 1;
          newScore += 100;
          return { ...star, collected: true };
        }
        return star;
      });
      if (newCollected > 0) {
        setCollected(c => c + newCollected);
        setScore(s => s + newScore);
        playPop(1 + Math.random() * 0.4);
      }
      return updated;
    });
  };

  const finishJump = () => {
    setIsPlaying(false);
    setGameOver(true);
    playChime();
    // Persist high score
    setHighScore((prevBest) => {
      const better = Math.max(prevBest, scoreRef.current);
      saveNumber(HS_KEY, better);
      return better;
    });
    setHighStars((prevBest) => {
      const better = Math.max(prevBest, collectedRef.current);
      saveNumber(STARS_KEY, better);
      return better;
    });
    setTimeout(() => {
      setGameOver(false);
      onCompleteRef.current?.(scoreRef.current, collectedRef.current);
    }, 500);
  };

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!isCharging && !gameOver) {
          setIsCharging(true);
          setPower(0);
        }
      }
    };
    const handleKeyUp = (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && isCharging && !gameOver) {
        handleMouseUp();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCharging, gameOver, power]);

  if (gameOver && score > 0) {
    const isNewBest = score >= highScore;
    return (
      <div className="height-game-over">
        <div className="over-score">
          <Star size={48} className="text-pink-500" /> <br />
          <strong>Height Achieved!</strong><br />
          {score} points <br />
          <small>{collected} golden stars!</small>
          {isNewBest && <div className="height-new-best">NEW HIGH SCORE! 🏅</div>}
          <div className="height-best-line">
            <span>Best: {highScore} pts</span>
            <span>{highStars} stars</span>
          </div>
        </div>
        <button className="primary-btn" onClick={() => {
          setIsPlaying(true);
          setScore(0);
          setCollected(0);
          setGameOver(false);
        }}>
          Play Again <Sparkles size={18} />
        </button>
      </div>
    );
  }

  if (!isPlaying) {
    return (
      <div className="height-game-start" onClick={() => setIsPlaying(true)}>
        <div className="game-instruct">
          <Trophy size={32} className="text-pink-600" />
          <strong>Reach the Top Shelf!</strong><br />
          Click or tap to charge your jump, then release to soar!
          <br />Collect golden stars and reach the top shelf for a special surprise.
          {highScore > 0 && <div className="height-best-line"><span>Best: {highScore} pts</span><span>{highStars} stars</span></div>}
        </div>
        <div className="game-preview">
          <div className="platform"></div>
          <div className="jyoti-stand">
            <div className="jyoti-body" />
            <div className="jyoti-head" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="height-game-container">
      <div className="height-game-bg" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onTouchMove={handleMouseMove} onTouchEnd={handleMouseUp}>
        {/* Platform / floor */}
        <div className="height-platform">
          <div className="height-platform-line" />
        </div>

        {/* Stars */}
        <div className="height-stars">
          {stars.map((star) => (
            <button
              key={star.id}
              className={`height-star${star.collected ? ' collected' : ''}`}
              style={{ left: `${star.x}%`, bottom: `${star.y}%` }}
              onClick={() => {
                if (star.collected) return;
                setStars(prev => prev.map(s => s.id === star.id ? { ...s, collected: true } : s));
                setCollected(c => c + 1);
                setScore(s => s + 100);
                playPop(1.1 + Math.random() * 0.3);
              }}
              aria-label={`Collect star at ${Math.round(star.y)}cm`}
            >
              <Star size={16} className="text-yellow-400" />
            </button>
          ))}
        </div>

        {/* Jyoti character */}
        <div
          className="height-jyoti"
          style={{ left: '50%', bottom: `${position}px`, transform: 'translateX(-50%)' }}
        >
          <div className="jyoti-silhouette">
            <div className="jyoti-hair">✦</div>
          </div>
        </div>
      </div>

      {/* Charge power bar */}
      {isCharging && !gameOver && (
        <div className="height-power-charge">
          <div className="power-bar-fill" style={{ width: `${power}%` }} />
          <span className="power-text">
            {Math.round(power)}% power <Zap size={12} className="inline" />
          </span>
        </div>
      )}

      {/* Charge button area (click/touch hold) */}
      {!isCharging && (
        <button className="height-charge-btn" onMouseDown={handleMouseDown} onTouchStart={handleMouseDown}>
          Hold to charge
        </button>
      )}

      {/* Control hint */}
      <div className="height-game-hint">
        {isCharging ? 'Release to jump!' : 'Hold, drag up, release to jump!'}
      </div>

      <div className="height-score-panel">
        <span>Score: {score}</span>
        <span>Stars: {collected}/{stars.length || 8}</span>
      </div>
    </div>
  );
}

export default HeightGame;