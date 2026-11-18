/**
 * Synthesised sound effects — no audio files required.
 * Works on phone, laptop, and any modern browser (Web Audio API).
 */

function ctx() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    return new Ctx();
  } catch (e) {
    return null;
  }
}

export function playTone({ freq = 440, freqEnd = null, type = "sine", gain = 0.18, duration = 0.08 } = {}) {
  const audio = ctx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, audio.currentTime + duration * 0.9);
  g.gain.setValueAtTime(gain, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}

// Quick rising "pop" — balloon / star collection
export const playPop = (pitch = 1) =>
  playTone({ freq: 420 * pitch, freqEnd: 840 * pitch, type: "sine", gain: 0.18, duration: 0.08 });

// Low boing — jump launch
export const playBoing = () => {
  playTone({ freq: 220, freqEnd: 440, type: "triangle", gain: 0.22, duration: 0.22 });
};

// Bright ascending chime — game complete / achievement
export const playChime = () => {
  const audio = ctx();
  if (!audio) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    setTimeout(() => playTone({ freq: f, type: "sine", gain: 0.16, duration: 0.35 }), i * 90);
  });
};

// Short click — button press
export const playClick = () =>
  playTone({ freq: 660, type: "square", gain: 0.08, duration: 0.03 });
