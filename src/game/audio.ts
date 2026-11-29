/** Lightweight Web Audio engine — fully procedural, fails silently. */

type Settings = { master: number; music: number; sfx: number };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engines: { osc: OscillatorNode; gain: GainNode; sub: OscillatorNode }[] = [];
  private musicTimer: number | null = null;
  private settings: Settings = { master: 0.8, music: 0.5, sfx: 0.8 };
  ok = true;

  init() {
    if (this.ctx || typeof window === "undefined") return;
    try {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) throw new Error("no audio");
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.settings.master;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.music * 0.35;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfx;
      this.sfxGain.connect(this.master);
    } catch {
      this.ok = false;
    }
  }

  resume() {
    this.init();
    this.ctx?.resume().catch(() => {});
  }

  applySettings(s: Settings) {
    this.settings = s;
    if (this.master) this.master.gain.value = s.master;
    if (this.musicGain) this.musicGain.gain.value = s.music * 0.35;
    if (this.sfxGain) this.sfxGain.gain.value = s.sfx;
  }

  private blip(freq: number, dur: number, type: OscillatorType = "square", vol = 0.2) {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.sfxGain);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch {
      /* ignore */
    }
  }

  private noise(dur: number, vol = 0.3, filterFreq = 1200) {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(this.sfxGain);
      src.start(t);
    } catch {
      /* ignore */
    }
  }

  ui() {
    this.blip(520, 0.07, "square", 0.12);
  }
  confirm() {
    this.blip(660, 0.09, "triangle", 0.18);
    setTimeout(() => this.blip(990, 0.12, "triangle", 0.16), 80);
  }
  countdown(n: number) {
    this.blip(n === 0 ? 880 : 440, n === 0 ? 0.5 : 0.18, "sawtooth", 0.22);
  }
  collide() {
    this.noise(0.25, 0.35, 900);
  }
  pickup() {
    this.blip(880, 0.08, "sine", 0.2);
    setTimeout(() => this.blip(1320, 0.12, "sine", 0.18), 60);
  }
  lap() {
    this.blip(760, 0.12, "triangle", 0.2);
    setTimeout(() => this.blip(1140, 0.2, "triangle", 0.18), 110);
  }
  boost() {
    this.noise(0.5, 0.25, 2600);
  }
  victory() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.blip(f, 0.35, "triangle", 0.22), i * 140),
    );
  }

  startEngines() {
    if (!this.ctx || !this.sfxGain || this.engines.length) return;
    try {
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        sub.type = "square";
        osc.frequency.value = 60;
        sub.frequency.value = 30;
        gain.gain.value = 0;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 900;
        osc.connect(gain);
        sub.connect(gain);
        gain.connect(filter).connect(this.sfxGain);
        osc.start();
        sub.start();
        this.engines.push({ osc, gain, sub });
      }
    } catch {
      /* ignore */
    }
  }

  updateEngine(i: number, rpm: number, boosting: boolean) {
    const e = this.engines[i];
    if (!e || !this.ctx) return;
    const f = 55 + rpm * 190 + (boosting ? 40 : 0);
    e.osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
    e.sub.frequency.setTargetAtTime(f / 2, this.ctx.currentTime, 0.05);
    e.gain.gain.setTargetAtTime(0.045 + rpm * 0.05, this.ctx.currentTime, 0.1);
  }

  stopEngines() {
    this.engines.forEach((e) => {
      try {
        e.osc.stop();
        e.sub.stop();
      } catch {
        /* ignore */
      }
    });
    this.engines = [];
  }

  startMusic() {
    if (!this.ctx || !this.musicGain || this.musicTimer !== null) return;
    const scale = [110, 146.83, 164.81, 196, 220, 261.63, 293.66];
    let step = 0;
    const tick = () => {
      if (!this.ctx || !this.musicGain) return;
      try {
        const t = this.ctx.currentTime;
        const pattern = [0, 3, 4, 2, 0, 5, 4, 1];
        const note = scale[pattern[step % 8] ?? 0] ?? 110;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = step % 2 ? "triangle" : "sawtooth";
        o.frequency.value = note * (step % 4 === 3 ? 2 : 1);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g).connect(this.musicGain);
        o.start(t);
        o.stop(t + 0.5);
        if (step % 2 === 0) this.kick();
      } catch {
        /* ignore */
      }
      step++;
    };
    tick();
    this.musicTimer = window.setInterval(tick, 250);
  }

  private kick() {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(this.musicGain);
    o.start(t);
    o.stop(t + 0.25);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new AudioEngine();
