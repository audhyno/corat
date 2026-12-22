// Bunyi pendek dibuat langsung di browser.
let a, nyala = true;
const NOT = { siap: [[523, 0], [784, .08]], giliran: [[392, 0], [523, .1]], kata: [[660, 0, .025]], hampir: [[494, 0], [466, .12]], benar: [[659, 0], [784, .09], [1047, .18]], ungkap: [[523, 0], [659, .1], [784, .2]], habis: [[392, 0], [330, .16], [262, .32]], menang: [[523, 0], [659, .13], [784, .26], [1047, .39], [784, .52], [1047, .65]] };
export const setBunyi = v => { nyala = v; };
export function bunyi(n) {
  if (!nyala || document.hidden) return;
  try { a ||= new (window.AudioContext || window.webkitAudioContext)(); if (a.state === 'suspended') a.resume(); } catch { return; }
  for (const [f, t, k = .12] of NOT[n]) for (const [x, v] of [[1, 1], [3.98, .22]]) { const o = a.createOscillator(), g = a.createGain(), w = a.currentTime + t + .02; o.frequency.value = f * x; g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(k * v, w + .006); g.gain.exponentialRampToValueAtTime(.0001, w + .42 / Math.sqrt(x)); o.connect(g).connect(a.destination); o.start(w); o.stop(w + .5); }
}
