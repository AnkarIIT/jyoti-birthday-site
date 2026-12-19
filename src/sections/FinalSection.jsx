import { memo, lazy, Suspense, useCallback, useState } from "react";
import { motion } from "framer-motion";
import { Heart, PartyPopper, Share2, Copy, Check } from "lucide-react";
import { playChime, playClick } from "../utils/sound";

// The certificate is canvas work that only matters at the very bottom of the
// page, so its drawing code is its own chunk.
const CertificateGenerator = lazy(() => import("../components/CertificateGenerator"));

/**
 * Section 07 — the sign-off, the last confetti button, a share row, and the certificate.
 *
 * The certificate reads the best scores and the verified height straight from
 * App state, which is hydrated from localStorage so it is never blank after a
 * reload.
 */
function FinalSection({ celebrate, skyRiseResult, jumpResult, heightCm }) {
  const [copied, setCopied] = useState(false);

  const shareUrl = useCallback(() => {
    if (typeof window === "undefined") return "";
    return window.location.href;
  }, []);

  const handleShare = async () => {
    playClick();
    const url = shareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Jyoti.exe — Birthday Edition",
          text: "A highly classified birthday file for Jyoti. Games, roasts, and a certificate!",
          url,
        });
        return;
      } catch {
        // User cancelled or share failed — fall through to clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API not available (e.g., insecure context) — silently ignore.
    }
  };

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
          {/* Reserves the button's space so the row does not reflow when the
              certificate chunk arrives. */}
          <Suspense fallback={<span className="primary-btn" aria-busy="true" aria-hidden="true" />}>
            <CertificateGenerator
              skyRiseScore={skyRiseResult.score}
              skyRisePopped={skyRiseResult.popped}
              jumpScore={jumpResult.score}
              jumpStars={jumpResult.stars}
              heightCm={heightCm}
            />
          </Suspense>
        </div>

        {/* Share row — works with Web Share API on mobile, falls back to
            clipboard copy. The "Copied!" toast is a tiny local state flip. */}
        <div className="share-row">
          <button type="button" className="share-btn" onClick={handleShare} aria-label="Share this page">
            <Share2 size={16} /> {copied ? <Check size={16} /> : "Share this case file"}
          </button>
          <button
            type="button"
            className="share-btn"
            onClick={() => {
              playClick();
              navigator.clipboard?.writeText(shareUrl());
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            aria-label="Copy link to case file"
          >
            <Copy size={16} /> {copied ? "Copied!" : "Copy link"}
          </button>
        </div>

        <div className="final-signoff">
          MADE WITH 50% ROASTS & 100% AFFECTION <Heart size={13} fill="currentColor" />
        </div>
      </motion.div>
    </section>
  );
}

export default memo(FinalSection);
