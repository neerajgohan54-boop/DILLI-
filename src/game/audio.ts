// Zero-dependency procedural Web Audio synthesizer for Dilli Heat

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastEngineTime = 0;
  private lastSirenTime = 0;
  private noiseBuffer: AudioBuffer | null = null;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted() {
    return this.muted;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playCash() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.055 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.24);
    });
  }

  public playDogBark() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.19].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now + offset);
      osc.frequency.exponentialRampToValueAtTime(210, now + offset + 0.11);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.09, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public playMetroChime() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Iconic 3-note Delhi Metro style announcement chime
    [659.25, 523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.22);
      gain.gain.setValueAtTime(0.0001, now + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.22 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.22);
      osc.stop(now + i * 0.22 + 0.5);
    });
  }

  public playHorn(type: 'car' | 'auto' | 'bullet' | 'cycle' | 'truck') {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (type === 'cycle') {
      // Hero cycle tring-tring bell
      [0, 0.11].forEach((off) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2150, now + off);
        gain.gain.setValueAtTime(0.11, now + off);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.24);
      });
      return;
    }

    if (type === 'truck') {
      // Deep dual-tone Tata pressure horn
      [165, 220].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 680;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
        gain.gain.setValueAtTime(0.1, now + 0.34);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        osc.connect(filter).connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.55);
      });
      return;
    }

    const base = type === 'auto' ? 490 : type === 'bullet' ? 370 : 310;
    const freqs = type === 'auto' ? [base] : [base, base * 1.25];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  public playEnginePulse(type: 'car' | 'auto' | 'bullet' | 'cycle' | 'truck', speedRatio: number) {
    const ctx = this.ready();
    if (!ctx || type === 'cycle') return;
    const now = ctx.currentTime;
    const interval =
      type === 'bullet'
        ? Math.max(0.07, 0.2 - speedRatio * 0.12)
        : type === 'truck'
        ? Math.max(0.08, 0.18 - speedRatio * 0.08)
        : Math.max(0.09, 0.18 - speedRatio * 0.08);
    if (now - this.lastEngineTime < interval) return;
    this.lastEngineTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (type === 'bullet') {
      // Iconic Royal Enfield Bullet dug-dug thump
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(72 + speedRatio * 48, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
      filter.frequency.value = 260;
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    } else if (type === 'truck') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52 + speedRatio * 36, now);
      filter.frequency.value = 210;
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    } else if (type === 'auto') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(105 + speedRatio * 95, now);
      filter.frequency.value = 460;
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(68 + speedRatio * 75, now);
      filter.frequency.value = 320;
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    }

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playHit(heavy: boolean, blocked = false) {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (blocked) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.07);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    // Punch body thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 160 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.18 : 0.1));
    gain.gain.setValueAtTime(heavy ? 0.24 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.2 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    // Impact slap noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = heavy ? 900 : 1600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.18 : 0.1, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.12 : 0.07));
      src.connect(filter).connect(ng).connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.14);
    }
  }

  public playKO() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.81, 196.0, 261.63].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.8);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public playGunshot(kind: 'katta' | 'pistol' | 'shotgun' | 'ak47') {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const dur = kind === 'shotgun' ? 0.28 : kind === 'katta' ? 0.22 : kind === 'ak47' ? 0.1 : 0.13;
    const vol = kind === 'shotgun' ? 0.24 : kind === 'katta' ? 0.2 : 0.14;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(kind === 'shotgun' ? 1400 : 2800, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(kind === 'shotgun' ? 115 : 150, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.12);
    bg.gain.setValueAtTime(vol * 0.7, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    boom.connect(bg).connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.15);
  }

  public playSirenTick(wantedLevel: number) {
    const ctx = this.ready();
    if (!ctx || wantedLevel <= 0) return;
    const now = ctx.currentTime;
    if (now - this.lastSirenTime < 1.1) return;
    this.lastSirenTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.42);
    osc.frequency.linearRampToValueAtTime(620, now + 0.85);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.028, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  public playCoupleChalan() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Playful whistle chirp
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1640, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(1220, now + 0.25);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
    setTimeout(() => this.playCash(), 120);
  }

  public playFightStart() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Dramatic gong-like chord
    [110, 165, 220].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      gain.gain.setValueAtTime(0.09, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.6);
    });
  }
}

export const sound = new SoundEngine();
