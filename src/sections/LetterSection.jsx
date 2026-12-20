import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, X } from "lucide-react";
import { playClick, playChime } from "../utils/sound";
import { LETTER } from "../content";
import { useReducedMotion } from "../hooks/useReducedMotion";

/**
 * Types out paragraphs sequentially with a typewriter effect.
 * Each paragraph completes before the next begins.
 */
function TypewriterText({ paragraphs, active, instant, speed = 30, pauseBetween = 700 }) {
  const [paraIndex, setParaIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const timerRef = useRef(null);

  const currentParagraph = paragraphs[paraIndex] ?? "";

  // Click-to-complete: jump straight to the end of the letter.
  useEffect(() => {
    if (instant) {
      setParaIndex(paragraphs.length);
      setCharIndex(0);
    }
  }, [instant, paragraphs.length]);

  useEffect(() => {
    if (!active) {
      setParaIndex(0);
      setCharIndex(0);
      return;
    }
    if (paraIndex >= paragraphs.length) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    const next = () => {
      if (charIndex < currentParagraph.length) {
        setCharIndex(charIndex + 1);
        timerRef.current = setTimeout(next, speed);
      } else if (paraIndex < paragraphs.length - 1) {
        timerRef.current = setTimeout(() => {
          setCharIndex(0);
          setParaIndex((prev) => prev + 1);
        }, pauseBetween);
      }
    };

    timerRef.current = setTimeout(next, speed);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active, paragraphs, paraIndex, charIndex, currentParagraph.length, speed, pauseBetween]);

  const typing = paraIndex < paragraphs.length && charIndex < currentParagraph.length;

  return (
    <>
      {paragraphs.map((p, i) => {
        if (i < paraIndex) {
          return <p key={i} className="letter-para">{p}</p>;
        }
        if (i === paraIndex) {
          return (
            <p key={i} className="letter-para">
              {currentParagraph.slice(0, charIndex)}
              {typing && <span className="typewriter-cursor" aria-hidden="true">|</span>}
            </p>
          );
        }
        return (
          <p key={i} className="letter-para" style={{ opacity: 0, height: 0 }} />
        );
      })}
      {typing && !instant && (
        <p className="typewriter-hint" aria-hidden="true">tap the letter to reveal it instantly</p>
      )}
    </>
  );
}

/**
 * Section 06 — the sealed letter with animated reveal.
 *
 * Animation sequence on open:
 *   1. Seal "pops" off the envelope
 *   2. Flap rotates open
 *   3. Letter paper slides out from under the flap
 *   4. Message panel slides up and types out character by character
 *
 * On close, everything reverses.
 *
 * The envelope is a real <button> — Enter/Space work natively.
 */
export default function LetterSection() {
  const reducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sealPopped, setSealPopped] = useState(false);
  const [typingSkipped, setTypingSkipped] = useState(false);
  const openTimerRef = useRef(null);

  // The greeting heads the message as the <h3>, so typing starts at the body.
  const paragraphsToType = [...LETTER.paragraphs, LETTER.signoff];

  const toggleLetter = useCallback(() => {
    playClick();
    if (!isOpen) {
      setIsOpen(true);
      setSealPopped(true);
      setTypingSkipped(false);
      // Seal (0.35s) -> flap (from 0.18s) -> paper (from 0.5s, 0.6s):
      // the message lands just as the paper finishes sliding out.
      openTimerRef.current = setTimeout(() => {
        setRevealed(true);
      }, reducedMotion ? 0 : 950);
    } else {
      setRevealed(false);
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      // Message fades first; envelope reversal (staggered in the animate
      // transitions below) starts a beat later.
      setTimeout(() => {
        setSealPopped(false);
        setIsOpen(false);
      }, reducedMotion ? 0 : 350);
    }
  }, [isOpen, reducedMotion]);

  const closeLetter = useCallback(() => {
    playClick();
    setRevealed(false);
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    setTimeout(() => {
      setSealPopped(false);
      setIsOpen(false);
    }, reducedMotion ? 0 : 350);
  }, [reducedMotion]);

  useEffect(() => {
    if (revealed && !reducedMotion) {
      playChime();
    }
  }, [revealed, reducedMotion]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
    };
  }, []);

  return (
    <section className="letter-section section-pad" id="letter">
      <div className="section-kicker">06 / A PLOT TWIST</div>
      <div className="letter-wrap">
        <div className="letter-stamp">
          TOP
          <br />
          SECRET
        </div>
        <div className="letter-intro">
          <span className="mini-label">{LETTER.kicker}</span>
          <h2>
            {LETTER.headingLead}
            <br />I MEAN <em>FOR REAL.</em>
          </h2>
          <p>{LETTER.intro}</p>
        </div>

        <motion.button
          type="button"
          className={`envelope ${isOpen ? "opened" : ""} ${sealPopped ? "seal-popped" : ""}`}
          onClick={toggleLetter}
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.98 }}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close the letter" : "Open the letter"}
        >
          <span className="envelope-back" />
          <motion.span
            className="letter-paper"
            animate={{
              y: isOpen ? -110 : 0,
              opacity: isOpen ? [1, 1, 0] : 1,
              transition: {
                duration: reducedMotion ? 0 : 0.6,
                delay: reducedMotion ? 0 : isOpen ? 0.5 : 0.3,
                ease: [0.22, 1, 0.36, 1],
                times: isOpen ? [0, 0.7, 1] : undefined,
              },
            }}
          >
            <Heart size={20} fill="currentColor" />
            <strong>{LETTER.greeting}</strong>
            <span>Tap to {isOpen ? "close" : "open"} your letter</span>
          </motion.span>
          <span className="envelope-front" />
          <motion.span
            className="envelope-flap"
            animate={{
              rotateX: isOpen ? 180 : 0,
              zIndex: isOpen ? 0 : 3,
              transition: {
                duration: reducedMotion ? 0 : 0.55,
                delay: reducedMotion ? 0 : isOpen ? 0.18 : 0.1,
                ease: [0.65, 0, 0.35, 1],
              },
            }}
          />
          <motion.span
            className="envelope-seal"
            animate={{
              scale: sealPopped ? [1, 1.35, 0] : 1,
              opacity: sealPopped ? [1, 1, 0] : 1,
              transition: {
                duration: reducedMotion ? 0 : sealPopped ? 0.35 : 0.4,
                delay: reducedMotion ? 0 : sealPopped ? 0 : 0.55,
                ease: sealPopped ? "easeOut" : [0.34, 1.56, 0.64, 1],
                times: sealPopped ? [0, 0.45, 1] : undefined,
              },
            }}
          >
          </motion.span>
        </motion.button>

        <AnimatePresence>
          {revealed && (
            <motion.div
              className="letter-message"
              initial={{ opacity: 0, y: 36, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 24,
                scale: 0.99,
                transition: {
                  duration: reducedMotion ? 0 : 0.4,
                  ease: [0.55, 0, 1, 0.45],
                },
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
              }
              onClick={() => setTypingSkipped(true)}
              title="Tap to reveal the full letter instantly"
            >
              <button
                type="button"
                className="close-letter"
                onClick={closeLetter}
                aria-label="Close letter"
              >
                <X size={16} />
              </button>
              <span className="mini-label">A NOTE FROM YOUR FAVOURITE PERSON</span>
              <h3>{LETTER.greeting}</h3>
              <TypewriterText
                paragraphs={paragraphsToType}
                active={revealed}
                instant={typingSkipped}
                speed={reducedMotion ? 1 : 35}
                pauseBetween={reducedMotion ? 0 : 420}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}