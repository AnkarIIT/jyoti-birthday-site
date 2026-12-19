import { memo } from "react";
import { motion } from "framer-motion";
import { Heart, PartyPopper } from "lucide-react";
import { playChime } from "../utils/sound";
import CertificateGenerator from "../components/CertificateGenerator";

/**
 * Section 07 — the sign-off, the last confetti button and the certificate.
 *
 * The certificate reads the best scores and the verified height straight from
 * App state, which is hydrated from localStorage so it is never blank after a
 * reload.
 */
function FinalSection({ celebrate, skyRiseResult, jumpResult, heightCm }) {
  return (
    <section className="final-section section-pad">
      <motion.div
        className="final-inner"
        initial={{ opacity: 0, y: 45 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="final-stars" aria-hidden="true">
          {"✦　♡　✧"}
        </div>
        <span className="mini-label">END OF REPORT · BEGINNING OF ANOTHER YEAR</span>
        <h2>
          STAY SHORT.
          <br />
          <em>STAY EXTRA.</em>
          <br />
          STAY YOU.
        </h2>
        <p>Happy birthday, Jyoti. The world is lucky to have you. Even if the top shelf isn't.</p>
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
            heightCm={heightCm}
          />
        </div>
        <div className="final-signoff">
          MADE WITH 50% ROASTS & 100% AFFECTION <Heart size={13} fill="currentColor" />
        </div>
      </motion.div>
    </section>
  );
}

export default memo(FinalSection);
