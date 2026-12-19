import { memo, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUpRight, PartyPopper } from "lucide-react";
import { playChime } from "../utils/sound";

/**
 * Section 00 — the opening greeting.
 *
 * The primary button never pretended to "unlock" anything (the sections below
 * were never locked); it celebrates and carries you to the case file instead.
 */
function Hero({ celebrate }) {
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleUnlock = () => {
    // The toast and confetti are position:fixed, so they stay on screen while
    // the page scrolls down to the case file.
    setToastVisible(true);
    playChime();
    celebrate();
    // Omitting `behavior` lets CSS decide, so prefers-reduced-motion can still
    // force an instant jump via its `scroll-behavior: auto` override.
    document.getElementById("case-file")?.scrollIntoView();
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 4000);
  };

  return (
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
            {/* To add a real photo: replace the .portrait-placeholder div below with
                <img src="/photos/jyoti-1.jpg" alt="Jyoti" className="portrait-photo" />
                and ensure the image file is in public/photos/ (Vite copies public/
                verbatim). The frame styles handle both the placeholder and the photo. */}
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
  );
}

// Memoised: its only prop (`celebrate`) is stable, so it skips re-renders when
// an unrelated part of the page (the height slider, a game score) updates.
export default memo(Hero);
