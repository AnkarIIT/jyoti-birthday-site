import { memo, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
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
  const [popping, setPopping] = useState(false);
  const popRafRef = useRef(null);
  const canvasRefs = useRef([null, null]);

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

  /** Fire two poppers from the bottom that rise and burst into confetti. */
  const handlePopConfetti = () => {
    playChime();
    setPopping(true);
    playClick();
    popRafRef.current = requestAnimationFrame(() => {
      setPopping(false);
    });
  };

  // Confetti burst animation on each popper canvas
  useEffect(() => {
    if (!popping) return;

    canvasRefs.current.forEach((canvas, i) => {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const dpr = window.devicePixelRatio || 1;
      ctx.scale(dpr, dpr);

      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const color = i === 0 ? "pink" : "purple";
      const particles = buildConfetti(cx, cy, color);

      const animate = () => {
        ctx.clearRect(0, 0, rect.width * 2, rect.height * 2);
        let remaining = 0;
        for (const p of particles) {
          if (p.life <= 0) continue;
          remaining++;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.15;
          p.life -= p.decay;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = `hsl(${p.hue}, 85%, 60%)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.1, p.size * p.life), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (remaining > 0) {
          popRafRef.current = requestAnimationFrame(animate);
        }
      };
      animate();
    });

    return () => {
      if (popRafRef.current) cancelAnimationFrame(popRafRef.current);
    };
  }, [popping]);

  // Build confetti particles for a popper at (x, y)
  const buildConfetti = (cx, cy, color) => {
    const particles = [];
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14;
      const speed = 2 + Math.random() * 4;
      particles.push({
        id: i,
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.015 + Math.random() * 0.01,
        size: 4 + Math.random() * 5,
        hue: color === "pink" ? 330 + Math.random() * 40 : 280 + Math.random() * 40,
      });
    }
    return particles;
  };

  return (
    <section className="final-section section-pad" id="final">
      <motion.div
        className="final-inner"
        initial={{ opacity: 0, y: 45 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="final-stars" aria-hidden="true">
          {"*　*　*"}
        </div>
        <span className="mini-label">End of report · Welcome to Budhapa</span>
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

        {/* Confetti pop button — two poppers rise from bottom and burst. */}
        <div className="pop-row">
          <button
            type="button"
            className="pop-btn"
            onClick={handlePopConfetti}
            aria-label="Pop confetti"
          >
            <PartyPopper size={16} /> POP CONFETTI
          </button>
          {popping && (
            <>
              <div className="popper popper-left" style={{ left: "25%" }}>
                <span className="popper-cone popper-cone-pink" />
                <canvas ref={(el) => (canvasRefs.current[0] = el)} className="popper-canvas" aria-hidden="true" />
              </div>
              <div className="popper popper-right" style={{ right: "25%" }}>
                <span className="popper-cone popper-cone-purple" />
                <canvas ref={(el) => (canvasRefs.current[1] = el)} className="popper-canvas" aria-hidden="true" />
              </div>
            </>
          )}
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
