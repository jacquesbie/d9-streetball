// Alle lyde laves i browseren, ingen lydfiler.
(function () {
  'use strict';
  let ac = null, out = null, noise = null, on = true;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? 0.55 : 0;
      // lidt rumklang, så det lyder af hal
      const len = ac.sampleRate * 1.1, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const cv = ac.createConvolver(), wet = ac.createGain(); cv.buffer = ir; wet.gain.value = 0.22; out.connect(ac.destination); out.connect(cv); cv.connect(wet); wet.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function tone(f0, f1, t, v, type = 'sine', at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0008, s + t); o.connect(g).connect(out); o.start(s); o.stop(s + t + 0.02); }
  function hiss(f, q, t, v, f1, type = 'bandpass', at = 0) { if (!ac) return; const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime + at; n.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (f1) b.frequency.exponentialRampToValueAtTime(f1, s + t); g.gain.setValueAtTime(0.0008, s); g.gain.linearRampToValueAtTime(v, s + Math.min(0.02, t / 4)); g.gain.exponentialRampToValueAtTime(0.0008, s + t); n.connect(b).connect(g).connect(out); n.start(s, Math.random() * 0.5); n.stop(s + t + 0.02); }
  window.D9Lyd = {
    init, get on() { return on; }, set on(v) { on = v; if (out) out.gain.value = v ? 0.55 : 0; },
    bounce(v = 1) { tone(150, 62, 0.11, 0.55 * v); hiss(900, 0.8, 0.03, 0.16 * v); },
    swish() { hiss(3200, 0.7, 0.32, 0.55, 1300); }, rim() { for (const [f, v] of [[412, 0.22], [623, 0.14], [1010, 0.08]]) tone(f, f * 0.985, 0.42, v, 'triangle'); hiss(1800, 2, 0.05, 0.2); },
    board() { tone(190, 120, 0.12, 0.4); hiss(700, 1, 0.06, 0.25); }, pass() { hiss(700, 0.8, 0.12, 0.14, 1500); }, grab() { hiss(1200, 0.9, 0.05, 0.26); tone(220, 130, 0.05, 0.16); },
    squeak() { tone(1500 + Math.random() * 700, 2300 + Math.random() * 500, 0.07, 0.035, 'sawtooth'); }, block() { hiss(1500, 0.8, 0.08, 0.6); tone(210, 90, 0.12, 0.5); }, dunk() { this.rim(); tone(95, 45, 0.3, 0.8); hiss(500, 0.7, 0.2, 0.5); },
    whistle() { for (const a of [0, 0.17]) { tone(2350, 2300, a ? 0.34 : 0.12, 0.1, 'square', a); tone(2420, 2380, a ? 0.34 : 0.12, 0.08, 'square', a); } },
    cheer(k = 1) { for (let i = 0; i < 7; i++) { const f = 260 + Math.random() * 280, a = Math.random() * 0.18; tone(f, f * (1.2 + Math.random() * 0.4), 0.35 + Math.random() * 0.4 * k, 0.045 * k, 'sawtooth', a); } hiss(1100, 0.6, 0.9 * k, 0.16 * k, 800); for (let i = 0; i < 12 * k; i++) hiss(1700, 1.1, 0.04, 0.16, 0, 'bandpass', 0.15 + Math.random() * 1.1 * k); },
    ui() { tone(520, 660, 0.05, 0.08, 'triangle'); },
  };
})();
