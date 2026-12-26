import { $, store } from './util.js';

let muted = !!store.get('npl:muted');
export const isMuted = () => muted;
export function toggleSound() { muted = !muted; store.set('npl:muted', muted); $('#btnSound').textContent = muted ? '🔇' : '🔊'; if (!muted) beep(660, .1); }
export let audio;
export function beep(freq, dur = .12, type = 'sine', vol = .08, when = 0) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t0 = audio.currentTime + when;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + dur);
  } catch {}
}
export const buzz = () => { beep(150, .5, 'sawtooth', .1); beep(110, .5, 'sawtooth', .1, .15); };
export const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => beep(f, .25, 'triangle', .1, i * .15));
export const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
document.addEventListener('pointerdown', () => { try { audio && audio.state === 'suspended' && audio.resume(); } catch {} }, { once: false });
