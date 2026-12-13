// audio.js — every sound is synthesised live with WebAudio: water, line,
// reel and the little jingle a good fish earns. No audio files at all.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceOn = false;
  }

  // Browsers insist on a gesture first; main.js calls this on first input.
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    this.startAmbience();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.85;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Lapping water: looped noise breathing through a slow low-pass sweep,
  // plus a soft sub hum so the estuary feels wide.
  startAmbience() {
    if (!this.ctx || this.ambienceOn) return;
    this.ambienceOn = true;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 190;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(); lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  splash(big = 1) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, t0);
    filter.frequency.exponentialRampToValueAtTime(420, t0 + 0.4);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22 * big, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t0);
    this.tone(210, 0.22, 'sine', 0.07 * big, 70);
  }

  castWhoosh() {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.35);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(500, t0);
    filter.frequency.exponentialRampToValueAtTime(2400, t0 + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.10, t0 + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t0);
  }

  plip() { this.tone(880, 0.14, 'sine', 0.10, 340); }
  biteAlarm() { this.tone(1180, 0.16, 'triangle', 0.18, 1560); this.tone(1560, 0.2, 'triangle', 0.14, 1180, 0.09); }
  hookSet() { this.tone(320, 0.18, 'triangle', 0.2, 640); this.splash(0.7); }
  reelClick() { this.tone(1900 + Math.random() * 500, 0.03, 'square', 0.028); }
  creak() { this.tone(140 + Math.random() * 60, 0.16, 'sawtooth', 0.035, 90); }
  snap() { this.tone(2400, 0.09, 'square', 0.16, 300); this.splash(0.5); }
  escape() { this.tone(520, 0.4, 'sine', 0.12, 180); this.splash(0.8); }
  coin() { this.tone(1320, 0.1, 'triangle', 0.12); this.tone(1760, 0.22, 'triangle', 0.12, null, 0.07); }
  buy() { this.coin(); this.tone(990, 0.25, 'triangle', 0.1, null, 0.14); }
  denied() { this.tone(190, 0.22, 'square', 0.07, 150); }
  bird() {
    const base = 2100 + Math.random() * 900;
    this.tone(base, 0.12, 'sine', 0.035, base * 1.35);
    this.tone(base * 1.2, 0.1, 'sine', 0.03, base * 0.9, 0.16);
  }

  catchJingle(rarity) {
    const scale = [523, 587, 659, 784, 880, 1046, 1318];
    const notes = 3 + Math.min(4, rarity);
    for (let i = 0; i < notes; i++) {
      this.tone(scale[Math.min(scale.length - 1, i + (rarity >= 4 ? 2 : 0))], 0.34, 'triangle', 0.15, null, i * 0.11);
    }
    if (rarity >= 4) this.tone(1568, 0.7, 'sine', 0.12, null, notes * 0.11);
  }
}
