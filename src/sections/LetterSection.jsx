import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, X } from "lucide-react";
import { playClick } from "../utils/sound";
import { LETTER } from "../content";

/**
 * Section 06 — the sealed letter.
 *
 * The envelope is a real <button>; its children are absolutely positioned (or
 * flex containers), so spans render exactly like the divs they replaced while
 * keeping the markup valid.
 */
export default function LetterSection() {
  const [letterOpen, setLetterOpen] = useState(false);

  const toggleLetter = () => {
    playClick();
    setLetterOpen((v) => !v);
  };

  const closeLetter = () => {
    playClick();
    setLetterOpen(false);
  };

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
          className={`envelope ${letterOpen ? "opened" : ""}`}
          onClick={toggleLetter}
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.98 }}
          aria-expanded={letterOpen}
        >
          <span className="envelope-back" />
          <span className="letter-paper">
            <Heart size={20} fill="currentColor" />
            <strong>{LETTER.greeting}</strong>
            <span>Tap to {letterOpen ? "close" : "open"} your letter</span>
          </span>
          <span className="envelope-front" />
          <span className="envelope-flap" />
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
                onClick={closeLetter}
                aria-label="Close letter"
              >
                <X size={16} />
              </button>
              <span className="mini-label">A NOTE FROM YOUR FAVOURITE PERSON</span>
              <h3>{LETTER.greeting}</h3>
              {LETTER.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 32)}>{paragraph}</p>
              ))}
              <strong>{LETTER.signoff}</strong>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
