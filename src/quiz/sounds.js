// Effets sonores synthétisés (Web Audio) : aucun fichier à télécharger.
// Coupables à tout moment ; le choix est mémorisé sur l'appareil.

let ctx = null;
const KEY = 'sfa_sound';

export function soundEnabled() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(on) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Stockage indisponible : le réglage vaut pour la session.
  }
}

function audio() {
  if (!soundEnabled()) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, start, duration, { type = 'sine', gain = 0.12, slide } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + duration);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

export const sfx = {
  click: () => tone(660, 0, 0.06, { type: 'triangle', gain: 0.05 }),
  correct: () => {
    tone(784, 0, 0.12, { type: 'triangle' });
    tone(1175, 0.09, 0.2, { type: 'triangle' });
  },
  wrong: () => tone(196, 0, 0.32, { type: 'sawtooth', gain: 0.06, slide: 120 }),
  combo: () => [880, 1109, 1319].forEach((f, i) => tone(f, i * 0.06, 0.12, { type: 'square', gain: 0.04 })),
  star: (i = 0) => tone(988 + i * 196, 0, 0.25, { type: 'triangle', gain: 0.1 }),
  levelUp: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, { type: 'triangle', gain: 0.1 })),
  launch: () => {
    const a = audio();
    if (!a) return;
    const duration = 2.4;
    const buffer = a.createBuffer(1, a.sampleRate * duration, a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = a.createBufferSource();
    source.buffer = buffer;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, a.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1800, a.currentTime + duration);
    const g = a.createGain();
    g.gain.value = 0.18;
    source.connect(filter).connect(g).connect(a.destination);
    source.start();
  },
};
