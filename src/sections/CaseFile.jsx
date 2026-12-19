import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { playPop } from "../utils/sound";
import { SCORE_KEYS } from "../utils/storage";
import { usePersistentState } from "../hooks/usePersistentState";
import { ROASTS } from "../content";

const CASE_NUMBER_MAX = 99;

/** Zero-padded case number, e.g. "CASE NO. 07". Stays sane past 99. */
function caseNumber(count) {
  const n = (count % CASE_NUMBER_MAX) + 1;
  return `CASE NO. ${String(n).padStart(2, "0")}`;
}

/** Section 01 — the stat cards and the live roast generator. */
export default function CaseFile() {
  // Persisted so reloading resumes the roast sequence where it left off.
  const [roastCount, setRoastCount] = usePersistentState(SCORE_KEYS.roastCount, 0);

  return (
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
          <span>{caseNumber(roastCount)}</span>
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
  );
}
