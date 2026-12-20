import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { playChime, playPop } from "../utils/sound";

const CAKE_DRIPS = [
  ["8%", 16],
  ["26%", 24],
  ["44%", 12],
  ["62%", 20],
  ["80%", 18],
];

/**
 * Section 03 — blow out the candles.
 *
 * A realistic two-tier birthday cake with piped frosting, dripping glaze,
 * and three candles. Blow out by clicking the cake or by blowing into the
 * microphone (Web Audio API). Relight by clicking again.
 */
function CakeSection({ celebrate }) {
  const [cakeLit, setCakeLit] = useState(true);
  const [micListening, setMicListening] = useState(false);
  const [micSupported, setMicSupported] = useState(null); // null = not tried yet
  const micStreamRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);

  const handleToggleCake = useCallback(() => {
    const blowingOut = cakeLit;
    setCakeLit(!cakeLit);
    if (blowingOut) {
      playChime();
      celebrate();
    } else {
      playPop(1.1);
    }
  }, [cakeLit, celebrate]);

  const stopMic = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    analyserRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setMicListening(false);
  }, []);

  const handleMicClick = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicSupported(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const mic = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      mic.connect(analyser);
      micStreamRef.current = stream;
      analyserRef.current = analyser;
      setMicSupported(true);
      setMicListening(true);

      const detect = () => {
        if (!analyserRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        if (avg > 140 && cakeLit) {
          setCakeLit(false);
          playChime();
          celebrate();
          stopMic();
          return;
        }
        rafRef.current = requestAnimationFrame(detect);
      };
      rafRef.current = requestAnimationFrame(detect);
    } catch {
      setMicSupported(false);
    }
  }, [cakeLit, stopMic, celebrate]);

  useEffect(() => stopMic, [stopMic]);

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
          {micSupported !== false && (
            <button
              type="button"
              className="mic-btn"
              onClick={handleMicClick}
              aria-label={micListening ? "Listening…" : "Blow into the microphone"}
              title={micListening ? "Listening for your breath…" : "Blow into the mic to blow out the candles"}
            >
              {micListening ? "MIC LISTENING…" : "MIC: BLOW INTO MIC"}
            </button>
          )}
        </div>
        <button
          type="button"
          className="cake-visual"
          onClick={handleToggleCake}
          aria-label={cakeLit ? "Blow out the candles" : "Relight the candles"}
        >
          <span className={`cake ${cakeLit ? "" : "blown"}`}>
            <span className="cake-glow" />
            <span className="cake-plate" />
            <span className="cake-tier cake-tier-bottom">
              <span className="frosting frosting-bottom">
                {CAKE_DRIPS.map(([left, height]) => (
                  <span key={left} className="drip" style={{ left, height }} />
                ))}
              </span>
              <span className="cake-name">JYOTI</span>
            </span>
            <span className="cake-tier cake-tier-top">
              <span className="frosting frosting-top">
                {CAKE_DRIPS.map(([left, height]) => (
                  <span key={left} className="drip" style={{ left, height }} />
                ))}
              </span>
              <span className="cake-top">HBD</span>
            </span>
            <span className="cake-candles">
              {[0, 1, 2].map((n) => (
                <span key={n} className="candle">
                  {cakeLit ? (
                    <span className="flame" style={{ animationDelay: `${n * 0.09}s` }} />
                  ) : (
                    <span className="smoke" style={{ animationDelay: `${n * 0.12}s` }} />
                  )}
                  <span className="candle-body" />
                </span>
              ))}
            </span>
          </span>
          <span className="cake-hint">
            {cakeLit ? "TAP THE CAKE TO BLOW" : "WISH ACCEPTED (TAP TO RELIGHT)"}
          </span>
        </button>
      </div>
    </section>
  );
}

export default memo(CakeSection);
