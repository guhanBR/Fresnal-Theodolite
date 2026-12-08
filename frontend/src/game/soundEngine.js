class MaritimeSoundEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.ambientNodes = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setPreferences({ soundEnabled, musicEnabled }) {
    if (typeof soundEnabled === 'boolean') this.soundEnabled = soundEnabled;
    if (typeof musicEnabled === 'boolean') {
      this.musicEnabled = musicEnabled;
      if (!musicEnabled) this.stopAmbient();
    }
  }

  playTone(freq, dur, type = 'sine', vol = 0.16, delay = 0) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  click() {
    this.playTone(640, 0.05, 'triangle', 0.1);
  }

  laserActivate() {
    this.playTone(320, 0.12, 'sawtooth', 0.08);
    this.playTone(880, 0.18, 'sine', 0.14, 0.04);
  }

  prismConnect() {
    this.playTone(587.33, 0.09, 'sine', 0.14);
    this.playTone(880, 0.14, 'triangle', 0.16, 0.06);
  }

  alignSuccess() {
    this.playTone(523.25, 0.1, 'triangle', 0.16);
    this.playTone(659.25, 0.1, 'triangle', 0.16, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.18, 0.16);
  }

  fail() {
    this.playTone(190, 0.16, 'sawtooth', 0.14);
    this.playTone(145, 0.22, 'sawtooth', 0.14, 0.11);
  }

  levelComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playTone(n, 0.24, 'triangle', 0.2, i * 0.11);
    });
  }

  startAmbient() {
    if (!this.musicEnabled || this.ambientNodes) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    // Gentle ocean surf noise + low lighthouse drone
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0.035;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.ambientNodes = { noise, gain };
  }

  stopAmbient() {
    if (this.ambientNodes) {
      try {
        this.ambientNodes.noise.stop();
      } catch {
        // ignore
      }
      this.ambientNodes = null;
    }
  }
}

export const soundEngine = new MaritimeSoundEngine();
