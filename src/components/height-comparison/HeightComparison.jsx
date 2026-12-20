import { useEffect, useState } from "react";
import { Ruler } from "lucide-react";
import { COMPARISON_OBJECTS, REAL_HEIGHT_CM, REAL_HEIGHT_LABEL } from "../../data/comparisonObjects";
import { getClassification } from "../../utils/scoring";
import { playChime, playClick, playPop } from "../../utils/sound";
import { useReducedMotion } from "../../hooks/useReducedMotion";

/**
 * The Height Investigation — a 3-step guessing game that replaces the old
 * slider/timeline/canvas explorer (7 components, one height).
 *
 *   intro  → "Are you actually as tall as you claim to be?"
 *   guess  → visitor claims a height in cm (with a live ft/in conversion)
 *   reveal → a wall ruler fills up beside Jyoti until the true 160 cm (5'3")
 *
 * The reveal is the only place the verified height changes: submitting a
 * guess pins the certificate height (App) to REAL_HEIGHT_CM via onHeightChange.
 */

const RULER_MAX_CM = 190; // headroom above 160 so the reveal can overshoot visually
const REVEAL_MS = 1600;
const CLAIM_MIN_CM = 100;
const CLAIM_MAX_CM = 210;
const CLAIM_CHIPS = [150, 155, 160, 165, 175];

/** 160 cm → 5′3″. Plain numbers in, birthday maths out. */
function cmToFeetInches(cm) {
  const totalInches = Math.round(cm / 2.54);
  return `${Math.floor(totalInches / 12)}′${totalInches % 12}″`;
}

function verdictForClaim(claimedCm) {
  const diff = claimedCm - REAL_HEIGHT_CM;
  if (Math.abs(diff) <= 2) {
    return "CERTIFIED ACCURATE! Suspiciously precise. Were you told, or did you measure her in her sleep?";
  }
  if (diff > 0) {
    return `You claimed ${claimedCm} cm. Reality stayed unbothered at ${REAL_HEIGHT_CM} cm — that's ${diff} cm of pure confidence.`;
  }
  return `You undersold her by ${Math.abs(diff)} cm! ${REAL_HEIGHT_CM} cm and still being underestimated — the audacity.`;
}

function HeightComparison({ onHeightChange }) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState("intro"); // intro | guess | reveal
  const [draftClaim, setDraftClaim] = useState("");
  const [claimedCm, setClaimedCm] = useState(null);
  const [revealedCm, setRevealedCm] = useState(0);
  const [claimError, setClaimError] = useState("");

  const draftValue = Number.parseInt(draftClaim, 10);
  const draftValid = Number.isFinite(draftValue);

  // Count 0 → REAL_HEIGHT_CM beside the ruler; reduced motion jumps straight there.
  useEffect(() => {
    if (step !== "reveal") return;
    onHeightChange?.(REAL_HEIGHT_CM);

    if (reducedMotion) {
      setRevealedCm(REAL_HEIGHT_CM);
      return undefined;
    }

    let rafId;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / REVEAL_MS);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic: fast start, gentle land
      setRevealedCm(Math.round(eased * REAL_HEIGHT_CM));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        playChime();
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // onHeightChange is a stable useCallback in App; re-running on it would restart the reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, reducedMotion]);

  const revealDone = revealedCm >= REAL_HEIGHT_CM;

  const handleSubmitClaim = (event) => {
    event.preventDefault();
    if (!draftValid || draftValue < CLAIM_MIN_CM || draftValue > CLAIM_MAX_CM) {
      setClaimError(`Pick a number between ${CLAIM_MIN_CM} and ${CLAIM_MAX_CM} cm. Wild claims only.`);
      return;
    }
    setClaimError("");
    setClaimedCm(draftValue);
    setRevealedCm(0);
    playPop(1.1);
    setStep("reveal");
  };

  const handlePlayAgain = () => {
    playClick();
    setStep("intro");
    setDraftClaim("");
    setClaimedCm(null);
    setRevealedCm(0);
    setClaimError("");
  };

  const pct = (cm) => `${(cm / RULER_MAX_CM) * 100}%`;

  return (
    <div className="height-investigation">
      {step === "intro" && (
        <div className="hi-panel hi-intro">
          <Ruler size={40} className="hi-icon" aria-hidden="true" />
          <h3 className="hi-title">HEIGHT CHECK!</h3>
          <p className="hi-lead">
            One tiny question… are you actually as tall as you claim to be?
          </p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              playClick();
              setStep("guess");
            }}
          >
            LET’S FIND OUT ♡
          </button>
        </div>
      )}

      {step === "guess" && (
        <form className="hi-panel" onSubmit={handleSubmitClaim} noValidate>
          <h3 className="hi-title-sm">📏 Height Investigation</h3>
          <p className="hi-lead">What do you think your height is? Let’s see how confident you are!</p>

          <label className="hi-label" htmlFor="hi-claim-input">
            Your claimed height (cm)
          </label>
          <div className="hi-claim-row">
            <input
              id="hi-claim-input"
              type="number"
              inputMode="numeric"
              min={CLAIM_MIN_CM}
              max={CLAIM_MAX_CM}
              value={draftClaim}
              onChange={(e) => {
                setDraftClaim(e.target.value);
                setClaimError("");
              }}
              className="hi-claim-input"
              aria-label="Your claimed height in cm"
              aria-invalid={claimError ? "true" : undefined}
              aria-describedby={claimError ? "hi-claim-error" : draftValid ? "hi-claim-conversion" : undefined}
              autoFocus
            />
            <span className="hi-unit">cm</span>
          </div>

          {draftValid && (
            <p className="hi-conversion" id="hi-claim-conversion" aria-live="polite">
              That’s {cmToFeetInches(draftValue)} of pure confidence.
            </p>
          )}
          {claimError && (
            <p className="hi-error" id="hi-claim-error" role="alert">
              {claimError}
            </p>
          )}

          <div className="hi-chips" role="group" aria-label="Quick height claims">
            {CLAIM_CHIPS.map((cm) => (
              <button
                key={cm}
                type="button"
                className={`hi-chip ${draftValue === cm ? "active" : ""}`}
                onClick={() => {
                  playClick();
                  setDraftClaim(String(cm));
                  setClaimError("");
                }}
                aria-pressed={draftValue === cm}
              >
                {cm} cm
              </button>
            ))}
          </div>

          <button type="submit" className="primary-btn hi-submit">
            SUBMIT MY HEIGHT ♡
          </button>
        </form>
      )}

      {step === "reveal" && (
        <div className="hi-panel">
          <div className="hi-stage" role="img" aria-label={`Jyoti measured against a wall ruler: ${REAL_HEIGHT_CM} centimetres, ${REAL_HEIGHT_LABEL}`}>
            {/* Wall ruler */}
            <div className="hi-ruler" aria-hidden="true">
              {Array.from({ length: RULER_MAX_CM / 10 + 1 }, (_, i) => i * 10).map((cm) => (
                <span key={cm} className={`hi-tick ${cm % 50 === 0 ? "major" : ""}`} style={{ bottom: pct(cm) }}>
                  {cm % 50 === 0 && <span className="hi-tick-label">{cm}</span>}
                </span>
              ))}
              {claimedCm !== null && (
                <span className="hi-claim-marker" style={{ bottom: pct(Math.min(claimedCm, RULER_MAX_CM)) }}>
                  CLAIM {claimedCm}
                </span>
              )}
              <span className="hi-head-marker" style={{ bottom: pct(revealedCm) }} />
            </div>

            {/* Jyoti — height is literally proportional to the revealed cm */}
            <div className="hi-figure-wrap" aria-hidden="true">
              <div className="hi-figure" style={{ height: pct(revealedCm) }}>
                <svg viewBox="0 0 100 200" preserveAspectRatio="xMidYMax meet" className="hi-figure-svg" focusable="false">
                  <circle cx="50" cy="38" r="26" fill="#ffe8ef" stroke="#1a1418" strokeWidth="3" />
                  <path d="M24 38a26 26 0 0 1 52 0Z" fill="#3b2430" />
                  <g transform="translate(72 16) rotate(-15)" fill="#e9458b">
                    <ellipse cx="-9" cy="0" rx="9" ry="5" />
                    <ellipse cx="9" cy="0" rx="9" ry="5" />
                    <circle r="4.5" fill="#c2185b" />
                  </g>
                  <circle cx="41" cy="40" r="3" fill="#1a1418" />
                  <circle cx="59" cy="40" r="3" fill="#1a1418" />
                  <path d="M43 50 q7 6 14 0" fill="none" stroke="#1a1418" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M50 64 L22 128 L78 128 Z" fill="#ffb7ce" stroke="#1a1418" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M36 128 L34 176 M64 128 L66 176" stroke="#1a1418" strokeWidth="6" strokeLinecap="round" />
                  <ellipse cx="33" cy="182" rx="10" ry="5" fill="#1a1418" />
                  <ellipse cx="67" cy="182" rx="10" ry="5" fill="#1a1418" />
                </svg>
                <div className="hi-live-height" aria-hidden="true">
                  {revealedCm} cm{revealDone ? ` · ${REAL_HEIGHT_LABEL}` : ""}
                </div>
              </div>
            </div>
          </div>

          {revealDone && claimedCm !== null && (
            <div className="hi-verdict" role="status">
              <p className="hi-certificate-kicker">OFFICIAL HEIGHT CERTIFICATE</p>
              <p className="hi-badge">{getClassification(REAL_HEIGHT_CM)}</p>
              <h3 className="hi-verdict-title">{REAL_HEIGHT_LABEL}, BIG ATTITUDE ♡</h3>
              <p className="hi-verdict-text">{verdictForClaim(claimedCm)}</p>
              <p className="hi-verdict-text hi-small">
                Height: {REAL_HEIGHT_CM} cm ({REAL_HEIGHT_LABEL}) — classified, but verified. Not tiny, not
                sky-high: officially travel-size, and still a giant in the hearts of her friends.
              </p>
            </div>
          )}

          {revealDone && (
            <>
              <ul className="hi-comparisons" aria-label="Jyoti compared with everyday objects">
                {COMPARISON_OBJECTS.map((obj) => {
                  const diff = REAL_HEIGHT_CM - obj.heightCm;
                  return (
                    <li key={obj.name} className="hi-comparison">
                      <span className="hi-comparison-name">
                        {obj.name} <small>{obj.heightCm} cm</small>
                      </span>
                      <span className="hi-comparison-diff">
                        {diff >= 0 ? `${diff} cm taller` : `${Math.abs(diff)} cm short — stool arc unlocked`}
                      </span>
                      <span className="hi-comparison-note">{obj.note}</span>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="primary-btn small-btn hi-again" onClick={handlePlayAgain}>
                MEASURE AGAIN ♡
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default HeightComparison;
