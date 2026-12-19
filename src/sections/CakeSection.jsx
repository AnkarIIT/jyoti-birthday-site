import { memo, useState } from "react";
import { Sparkles } from "lucide-react";
import { playChime, playPop } from "../utils/sound";

const CAKE_DRIPS = [
  ["9%", 14],
  ["27%", 22],
  ["47%", 11],
  ["66%", 20],
  ["86%", 15],
];

/**
 * Section 03 — blow out the candles.
 *
 * The cake is a real <button> rather than a div with role="button" and a
 * hand-rolled key handler: Enter and Space then come free from the platform.
 * Every element inside it is a flex item (or absolutely positioned), so the
 * spans used to keep the markup valid render exactly like the old divs.
 */
function CakeSection({ celebrate }) {
  const [cakeLit, setCakeLit] = useState(true);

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
        <button
          type="button"
          className="cake-visual"
          onClick={handleToggleCake}
          aria-label={cakeLit ? "Blow out the candles" : "Relight the candles"}
        >
          <span className="cake-sparkle sparkle-a">✦</span>
          <span className="cake-sparkle sparkle-b">✧</span>
          <span className={`cake${cakeLit ? "" : " blown"}`}>
            <span className="cake-glow" />
            <span className="cake-candles">
              {[0, 1, 2].map((n) => (
                <span key={n} className="candle">
                  {cakeLit ? (
                    <i className="flame" style={{ animationDelay: `${n * 0.09}s` }} />
                  ) : (
                    <i className="smoke" style={{ animationDelay: `${n * 0.12}s` }} />
                  )}
                  <i className="candle-body" />
                </span>
              ))}
            </span>
            <span className="cake-tier cake-tier-top">
              <i className="frosting">
                {CAKE_DRIPS.map(([left, height]) => (
                  <b key={left} style={{ left, height }} />
                ))}
              </i>
              <span className="cake-top">HBD</span>
            </span>
            <span className="cake-tier cake-tier-bottom">
              <i className="frosting">
                {CAKE_DRIPS.map(([left, height]) => (
                  <b key={left} style={{ left, height }} />
                ))}
              </i>
              <span className="cake-name">JYOTI</span>
            </span>
            <span className="cake-plate" />
          </span>
          <span className="cake-hint">
            {cakeLit ? "TAP THE CAKE TO BLOW" : "WISH ACCEPTED ✨ (TAP TO RELIGHT)"}
          </span>
        </button>
      </div>
    </section>
  );
}

export default memo(CakeSection);
