// Small WebAudio sound bank. Every sound is synthesized, no audio files.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
  }

  tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol = 0.18, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  click() { this.tone(660, 0.07, 'triangle', 0.15); }
  countBeep(go) { this.tone(go ? 880 : 440, go ? 0.45 : 0.16, 'square', 0.14); }
  pickup() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.2, null, i * 0.06)); }
  boost() { this.noise(0.5, 0.22); this.tone(220, 0.5, 'sawtooth', 0.1, 660); }
  shield() { this.tone(392, 0.3, 'sine', 0.2, 587); }
  shieldPop() { this.noise(0.18, 0.2); this.tone(740, 0.18, 'sine', 0.18, 240); }
  magnet() { this.tone(180, 0.4, 'square', 0.12, 520); this.noise(0.3, 0.1); }
  drop() { this.tone(300, 0.22, 'sine', 0.16, 90); }
  crown() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, null, i * 0.09)); }
  spin() { this.tone(620, 0.55, 'sawtooth', 0.13, 140); this.noise(0.4, 0.14); }
  cometLaunch() { this.tone(320, 0.55, 'sawtooth', 0.12, 1250); this.noise(0.45, 0.1); }
  cometHit() { this.noise(0.35, 0.24); this.tone(150, 0.4, 'square', 0.16, 60); }
  warning() { this.tone(980, 0.13, 'square', 0.14); this.tone(980, 0.13, 'square', 0.14, null, 0.18); }
  rocketStart() { this.noise(0.7, 0.26); this.tone(180, 0.7, 'sawtooth', 0.13, 880); }
  slingshot() { this.noise(0.65, 0.3); this.tone(300, 0.65, 'sawtooth', 0.12, 1500); this.tone(600, 0.5, 'triangle', 0.14, 1800, 0.05); }
  thud() { this.tone(90, 0.18, 'sine', 0.3, 45); this.noise(0.12, 0.16); }
  lap() { this.tone(784, 0.16, 'triangle', 0.2); this.tone(1046, 0.24, 'triangle', 0.2, null, 0.13); }
  fanfare(won) {
    const notes = won ? [523, 659, 784, 1046, 784, 1046] : [392, 523, 659, 784];
    notes.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.22, null, i * 0.16));
  }

  engine(speedPct, boosting) {
    if (!this.ctx || this.muted) return;
    if (!this.engineOsc) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.035;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
      this.engineOsc.start();
    }
    this.engineOsc.frequency.value = 55 + speedPct * (boosting ? 210 : 165);
    this.engineGain.gain.value = 0.025 + speedPct * 0.03;
  }

  engineOff() {
    if (this.engineGain) this.engineGain.gain.value = 0;
  }
}
