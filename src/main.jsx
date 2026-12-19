import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import { AnimatePresence, MotionConfig, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowDown,
  ArrowUpRight,
  Heart,
  Volume2,
  VolumeX,
  Sparkles,
  X,
  PartyPopper,
} from "lucide-react";
import "./style.css";
import HeightGame from "./components/HeightGame";
import HeightComparison from "./components/HeightComparison";
import CertificateGenerator from "./components/CertificateGenerator";
import SkyRise from "./components/SkyRise";
import { isSoundMuted, playChime, playClick, playPop, toggleSoundMuted } from "./utils/sound";
import { SCORE_KEYS, loadNumber, migrateStorage } from "./utils/storage";
import { usePersistentState } from "./hooks/usePersistentState";

const ROASTS = [
  "Height: pocket edition. Attitude: IMAX experience.",
  "She doesn't enter a room. Her drama arrives 10 minutes before her.",
  "If overthinking burned calories, she'd be a fitness icon.",
  "Small in height, unlimited in complaints. Truly premium packaging.",
  "Her mood has more plot twists than a thriller series.",
  "Can reach the stars emotionally. The top shelf? Negotiable.",
];

const CONFETTI_COLORS = ["#ff6b9a", "#ffd166", "#9b8cff", "#72d6c2", "#ff9f68"];

const CAKE_DRIPS = [
  ["9%", 14],
  ["27%", 22],
  ["47%", 11],
  ["66%", 20],
  ["86%", 15],
];

function Confetti({ active }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 75 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 0.8}s`,
        duration: `${2.4 + Math.random() * 2}s`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: `${Math.random() * 360}deg`,
      })),
    []
  );

  if (!active) return null;
  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <i
          key={p.id}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
            background: p.color,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
}

function App() {
  const [toastVisible, setToastVisible] = useState(false);
  const [cakeLit, setCakeLit] = useState(true);
  const [letterOpen, setLetterOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  // Roast counter survives a reload so the case file resumes where it left off.
  const [roastCount, setRoastCount] = usePersistentState(SCORE_KEYS.roastCount, 0);
  // Start from the saved bests so the certificate is not blank after a reload.
  const [skyRiseResult, setSkyRiseResult] = useState(() => ({
    score: loadNumber(SCORE_KEYS.skyRiseScore),
    popped: loadNumber(SCORE_KEYS.skyRisePopped),
  }));
  const [jumpResult, setJumpResult] = useState(() => ({
    score: loadNumber(SCORE_KEYS.jumpScore),
    stars: loadNumber(SCORE_KEYS.jumpStars),
  }));
  // The certificate prints this as "Verified Height", so it must survive a
  // reload like every other stat.
  const [jyotiHeightCm, setJyotiHeightCm] = usePersistentState(SCORE_KEYS.heightCm, 150);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const confettiTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current) {
        clearTimeout(confettiTimerRef.current);
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const celebrate = () => {
    setConfetti(true);
    if (confettiTimerRef.current) {
      clearTimeout(confettiTimerRef.current);
    }
    confettiTimerRef.current = window.setTimeout(() => setConfetti(false), 4500);
  };

  const handleUnlock = () => {
    // The sections below were never actually locked, so instead of pretending
    // to "unlock" them this button does something real: it fires the
    // celebration and carries you down to the case file. The toast and
    // confetti are position:fixed, so they stay visible during the scroll.
    setToastVisible(true);
    playChime();
    celebrate();
    // Omitting `behavior` lets CSS decide, so prefers-reduced-motion can
    // still force an instant jump via its `scroll-behavior: auto` override.
    document.getElementById("case-file")?.scrollIntoView();
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 4000);
  };

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMuted();
    setMuted(nextMuted);
    if (!nextMuted) {
      playClick();
    }
  };

  const handleToggleCake = () => {
    const blowingOut = cakeLit;
    setCakeLit(!cakeLit);
    if (blowingOut) {
      playChime();
      celebrate();
    } else {
      playPop(1.1);
    }
  };

  return (
    <div className="site-shell">
      <motion.div className="reading-progress" style={{ width: progress }} />
      <Confetti active={confetti} />

      <nav className="topbar">
        <a className="brand" href="#top">
          JYOTI<span>.EXE</span>
        </a>
        <div className="nav-right">
          <span className="classified">
            <i /> CLASSIFIED BIRTHDAY FILE
          </span>
          <button
            type="button"
            className={`sound-toggle ${muted ? "" : "sound-on"}`}
            onClick={handleToggleSound}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            title={muted ? "Sound muted (tap to unmute)" : "Sound on (tap to mute)"}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </nav>

      <main>
        <section className="hero section-pad" id="top">
          <div className="hero-grid">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="eyebrow"
              >
                <span className="eyebrow-dot" /> AN OFFICIAL INVESTIGATION · EST. HER BIRTHDAY
              </motion.div>
              <motion.h1
                initial={{ y: 35, opacity: 0, rotate: -3 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 70, damping: 12, delay: 0.1 }}
              >
                HAPPY BIRTHDAY,
                <br />
                <em>JYOTI.</em>
              </motion.h1>
              <motion.p
                className="hero-sub"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.65 }}
              >
                A tiny human. A gigantic personality.{" "}
                <strong>An unnecessarily dramatic amount of love.</strong>
              </motion.p>
              <div className="hero-actions">
                <button type="button" className="primary-btn" onClick={handleUnlock}>
                  UNLOCK THE CHAOS <ArrowUpRight size={17} />
                </button>
                <a href="#case-file" className="text-link">
                  VIEW HER CASE FILE <ArrowDown size={14} />
                </a>
              </div>
              <div className="hero-footnote">
                <span>⚠</span> Warning: contains friendly insults and suspicious affection.
              </div>
            </div>
            <motion.div
              className="hero-art"
              initial={{ opacity: 0, scale: 0.88, rotate: 4 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 90, delay: 0.25 }}
            >
              <div className="art-sticker sticker-top">100% DRAMA</div>
              <div className="portrait-frame">
                <div className="portrait-placeholder">
                  <span className="portrait-emoji">🎀</span>
                  <span className="portrait-big">J</span>
                  <small>YOUR PHOTO GOES HERE</small>
                </div>
                <div className="portrait-caption">
                  THE SUSPECT <span>♡</span>
                </div>
              </div>
              <div className="art-sticker sticker-bottom">
                POCKET-SIZED
                <br />
                MENACE™
              </div>
              <motion.div
                className="orbit orbit-one"
                animate={{ rotate: 360 }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
              >
                ✳
              </motion.div>
              <motion.div
                className="orbit orbit-two"
                animate={{ y: [0, -12, 0], rotate: [0, 12, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                ♡
              </motion.div>
            </motion.div>
          </div>
          <div className="scroll-cue">
            <span /> SCROLL TO INVESTIGATE
          </div>
          <AnimatePresence>
            {toastVisible && (
              <motion.div
                className="unlock-toast"
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <PartyPopper size={18} /> Access granted. Common sense revoked.
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className="ticker" aria-label="Birthday ticker">
          <div className="ticker-track">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i}>
                HAPPY BIRTHDAY JYOTI ✳ CERTIFIED DRAMA QUEEN ✳ SMALL PACKAGE, BIG PROBLEMS ✳ WE LOVE
                YOU ANYWAY ✳
              </span>
            ))}
          </div>
        </section>

        <section className="case-section section-pad" id="case-file">
          <div className="section-kicker">01 / THE INVESTIGATION</div>
          <div className="section-heading-row">
            <h2>
              THE CASE
              <br />
              <em>AGAINST JYOTI.</em>
            </h2>
            <p>
              After extensive research (approximately 4 minutes), we have uncovered some deeply
              concerning behaviour.
            </p>
          </div>
          <div className="stats-grid">
            <div className="stat-card stat-pink">
              <span className="stat-label">HEIGHT STATUS</span>
              <strong>
                POCKET
                <br />
                SIZE
              </strong>
              <span className="stat-foot">Travel-friendly human.</span>
              <span className="stat-doodle">↗</span>
            </div>
            <div className="stat-card stat-yellow">
              <span className="stat-label">DRAMA LEVEL</span>
              <strong>∞ / 10</strong>
              <span className="stat-foot">No known upper limit.</span>
              <span className="stat-doodle">✳</span>
            </div>
            <div className="stat-card stat-lilac">
              <span className="stat-label">ATTITUDE</span>
              <strong>PREMIUM</strong>
              <span className="stat-foot">Free trial not available.</span>
              <span className="stat-doodle">♡</span>
            </div>
          </div>
          <div className="roast-box">
            <div className="roast-top">
              <span>LIVE ROAST GENERATOR</span>
              <span>CASE NO. 0{roastCount + 1}</span>
            </div>
            <div className="roast-content">
              <div className="roast-emoji">🧍🏻‍♀️</div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={roastCount}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                >
                  {ROASTS[roastCount % ROASTS.length]}
                </motion.p>
              </AnimatePresence>
            </div>
            <button
              type="button"
              className="roast-button"
              onClick={() => {
                playPop(0.95);
                setRoastCount((v) => v + 1);
              }}
            >
              ROAST HER AGAIN <Sparkles size={15} />
            </button>
          </div>
        </section>

        <section className="game-section section-pad" id="sky-rise">
          <div className="section-kicker">02 / SKY RISE</div>
          <div className="section-heading-row">
            <h2>
              SKY RISE
              <br />
              <em>BALLOON BLITZ</em>
            </h2>
            <p>
              Birthday balloons escape the stratosphere once a year. Catch them. Smash your score.
            </p>
          </div>
          <SkyRise
            onGameEnd={(score, popped) => {
              setSkyRiseResult({ score, popped });
              if (score > 0) celebrate();
            }}
          />
        </section>

        <section className="cake-section section-pad" id="cake">
          <div className="section-kicker">03 / THE BIRTHDAY CEREMONY</div>
          <div className="cake-card">
            <div className="cake-copy">
              <span className="mini-label">A VERY SERIOUS CEREMONY</span>
              <h2>
                MAKE A WISH,
                <br />
                <em>SHORTY.</em>
              </h2>
              <p>We got you a cake. Reaching the candles is your own side quest.</p>
              <button type="button" className="primary-btn dark-btn" onClick={handleToggleCake}>
                {cakeLit ? "BLOW OUT THE CANDLES" : "RELIGHT THE CANDLES"} <Sparkles size={16} />
              </button>
            </div>
            <div
              className="cake-visual"
              onClick={handleToggleCake}
              onKeyDown={(e) => {
                if (e.code === "Enter" || e.code === "Space") {
                  e.preventDefault();
                  handleToggleCake();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={cakeLit ? "Blow out the candles" : "Relight the candles"}
            >
              <span className="cake-sparkle sparkle-a">✦</span>
              <span className="cake-sparkle sparkle-b">✧</span>
              <div className={`cake${cakeLit ? "" : " blown"}`}>
                <div className="cake-glow" />
                <div className="cake-candles">
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="candle">
                      {cakeLit ? (
                        <i className="flame" style={{ animationDelay: `${n * 0.09}s` }} />
                      ) : (
                        <i className="smoke" style={{ animationDelay: `${n * 0.12}s` }} />
                      )}
                      <i className="candle-body" />
                    </div>
                  ))}
                </div>
                <div className="cake-tier cake-tier-top">
                  <i className="frosting">
                    {CAKE_DRIPS.map(([left, height]) => (
                      <b key={left} style={{ left, height }} />
                    ))}
                  </i>
                  <span className="cake-top">HBD</span>
                </div>
                <div className="cake-tier cake-tier-bottom">
                  <i className="frosting">
                    {CAKE_DRIPS.map(([left, height]) => (
                      <b key={left} style={{ left, height }} />
                    ))}
                  </i>
                  <span className="cake-name">JYOTI</span>
                </div>
                <div className="cake-plate" />
              </div>
              <span className="cake-hint">
                {cakeLit ? "TAP THE CAKE TO BLOW" : "WISH ACCEPTED ✨ (TAP TO RELIGHT)"}
              </span>
            </div>
          </div>
        </section>

        <section className="game-section section-pad" id="game-zone">
          <div className="section-kicker">04 / PLAY ZONE</div>
          <div className="section-heading-row">
            <h2>REACH THE TOP SHELF</h2>
            <p>Charge your jump and collect the stars, shorty.</p>
          </div>
          <HeightGame
            onComplete={(score, stars) => {
              setJumpResult({ score, stars });
              if (score > 0) celebrate();
            }}
          />
        </section>

        <section className="height-comparison section-pad" id="height-comp">
          <div className="section-kicker">05 / HEIGHT ANALYSIS</div>
          <div className="section-heading-row">
            <h2>HEIGHT COMPARISON</h2>
            <p>See how Jyoti measures up</p>
          </div>
          <HeightComparison heightCm={jyotiHeightCm} onHeightChange={setJyotiHeightCm} />
        </section>

        <section className="letter-section section-pad" id="letter">
          <div className="section-kicker">06 / A PLOT TWIST</div>
          <div className="letter-wrap">
            <div className="letter-stamp">
              TOP
              <br />
              SECRET
            </div>
            <div className="letter-intro">
              <span className="mini-label">OKAY, JOKES APART...</span>
              <h2>
                ONE THING
                <br />I MEAN <em>FOR REAL.</em>
              </h2>
              <p>Behind every roast is a person who's genuinely glad you're around.</p>
            </div>
            <motion.button
              type="button"
              className={`envelope ${letterOpen ? "opened" : ""}`}
              onClick={() => {
                playClick();
                setLetterOpen((v) => !v);
              }}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="envelope-back" />
              <div className="letter-paper">
                <Heart size={20} fill="currentColor" />
                <strong>Dear Jyoti,</strong>
                <span>Tap to {letterOpen ? "close" : "open"} your letter</span>
              </div>
              <div className="envelope-front" />
              <div className="envelope-flap" />
              <span className="envelope-seal">♡</span>
            </motion.button>
            <AnimatePresence>
              {letterOpen && (
                <motion.div
                  className="letter-message"
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12 }}
                >
                  <button
                    type="button"
                    className="close-letter"
                    onClick={() => {
                      playClick();
                      setLetterOpen(false);
                    }}
                    aria-label="Close letter"
                  >
                    <X size={16} />
                  </button>
                  <span className="mini-label">A NOTE FROM YOUR FAVOURITE PERSON</span>
                  <h3>Dear Jyoti,</h3>
                  <p>
                    I make fun of your height and your dramatic personality, but honestly, life
                    would be a lot less entertaining without you. Thank you for being exactly the
                    kind of person you are — chaotic, memorable, and genuinely special.
                  </p>
                  <p>
                    I hope this year brings you ridiculous amounts of happiness, new memories, and
                    absolutely no need to reach the top shelf. Happy birthday. Stay the same (maybe
                    grow a little, if possible).
                  </p>
                  <strong>With lots of love, and slightly less respect for your height. ♡</strong>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <section className="final-section section-pad">
          <motion.div
            className="final-inner"
            initial={{ opacity: 0, y: 45 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="final-stars">{"✦　♡　✧"}</div>
            <span className="mini-label">END OF REPORT · BEGINNING OF ANOTHER YEAR</span>
            <h2>
              STAY SHORT.
              <br />
              <em>STAY EXTRA.</em>
              <br />
              STAY YOU.
            </h2>
            <p>
              Happy birthday, Jyoti. The world is lucky to have you. Even if the top shelf isn't.
            </p>
            <div className="final-actions">
              <button
                type="button"
                className="final-button"
                onClick={() => {
                  playChime();
                  celebrate();
                }}
              >
                ONE LAST CONFETTI ATTACK <PartyPopper size={17} />
              </button>
              <CertificateGenerator
                skyRiseScore={skyRiseResult.score}
                skyRisePopped={skyRiseResult.popped}
                jumpScore={jumpResult.score}
                jumpStars={jumpResult.stars}
                heightCm={jyotiHeightCm}
              />
            </div>
            <div className="final-signoff">
              MADE WITH 50% ROASTS & 100% AFFECTION <Heart size={13} fill="currentColor" />
            </div>
          </motion.div>
        </section>
      </main>

      <footer>
        <span>JYOTI.EXE © BIRTHDAY EDITION</span>
        <span>NO HEIGHT WAS ADDED IN THE MAKING OF THIS WEBSITE.</span>
      </footer>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ padding: "15vh 8vw", textAlign: "center" }}>
        <h1>This page tripped over its own feet.</h1>
        <p>The confetti is fine. Everything else needs a reload.</p>
        <button className="primary-btn" type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

// Upgrade older stored data before anything reads it.
migrateStorage();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>
);
