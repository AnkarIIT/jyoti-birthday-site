/**
 * Synthesised sound effects — no audio files required.
 * Uses a shared AudioContext and respects global mute state.
 */
import { SCORE_KEYS, loadNumber, saveNumber } from "./storage";

let sharedCtx = null;
let muted = loadNumber(SCORE_KEYS.muted) === 1;

function getAudioCtx() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new Ctx();
    }
    if (sharedCtx.state === "suspended") {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(nextMuted) {
  muted = Boolean(nextMuted);
  saveNumber(SCORE_KEYS.muted, muted ? 1 : 0);
  if (!muted) {
    getAudioCtx();
  }
  return muted;
}

export function toggleSoundMuted() {
  return setSoundMuted(!muted);
}

export function playTone({
  freq = 440,
  freqEnd = null,
  type = "sine",
  gain = 0.16,
  duration = 0.08,
} = {}) {
  if (muted) return;
  const audio = getAudioCtx();
  if (!audio) return;

  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration * 0.9);
    }
    g.gain.setValueAtTime(Math.max(0.0001, gain), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

// Quick rising "pop" — balloon / star collection
export const playPop = (pitch = 1) =>
  playTone({ freq: 420 * pitch, freqEnd: 840 * pitch, type: "sine", gain: 0.16, duration: 0.08 });

// Low boing — jump launch
export const playBoing = () => {
  playTone({ freq: 220, freqEnd: 460, type: "triangle", gain: 0.2, duration: 0.22 });
};

// Bright ascending chime — game complete / achievement
export const playChime = () => {
  if (muted) return;
  const audio = getAudioCtx();
  if (!audio) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    setTimeout(() => playTone({ freq: f, type: "sine", gain: 0.14, duration: 0.32 }), i * 85);
  });
};

// Short click — button / roast / UI press
export const playClick = () =>
  playTone({ freq: 660, freqEnd: 520, type: "triangle", gain: 0.08, duration: 0.04 });
