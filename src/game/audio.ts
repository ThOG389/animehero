class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gain = 0.2, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, gain: number, freq: number, q = 1, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const frames = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  hit(heavy = false) {
    this.noise(heavy ? 0.3 : 0.15, heavy ? 0.5 : 0.32, heavy ? 320 : 780, 0.9);
    this.tone(heavy ? 110 : 190, 45, heavy ? 0.26 : 0.13, "sine", heavy ? 0.45 : 0.24);
  }

  block() {
    this.noise(0.13, 0.22, 1900, 2.4);
    this.tone(420, 210, 0.12, "square", 0.1);
  }

  swing() {
    this.noise(0.11, 0.14, 1600, 1.4);
  }

  dash() {
    this.noise(0.22, 0.2, 900, 0.8);
    this.tone(240, 520, 0.18, "sine", 0.1);
  }

  special() {
    this.tone(220, 660, 0.5, "sawtooth", 0.12);
    this.tone(440, 880, 0.45, "sine", 0.1, 0.05);
    this.noise(0.4, 0.18, 1200, 0.7);
  }

  beam() {
    this.tone(880, 180, 0.42, "sawtooth", 0.16);
    this.noise(0.36, 0.26, 2400, 0.6);
  }

  explode() {
    this.noise(0.7, 0.55, 140, 0.6);
    this.tone(90, 32, 0.6, "sine", 0.5);
  }

  ko() {
    this.tone(220, 55, 0.9, "triangle", 0.35);
    this.noise(0.8, 0.35, 260, 0.5);
    this.tone(440, 110, 0.7, "sine", 0.18, 0.08);
  }

  announce() {
    this.tone(560, 560, 0.1, "triangle", 0.13);
    this.tone(840, 840, 0.16, "triangle", 0.1, 0.11);
  }

  select() {
    this.tone(540, 760, 0.1, "triangle", 0.12);
  }

  ui() {
    this.tone(320, 420, 0.07, "sine", 0.08);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, n, 0.3, "triangle", 0.16, i * 0.13));
  }
}

export const sfx = new Sfx();
