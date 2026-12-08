/* ============================================================
   FRESNAL THEODOLITE - Procedural Sound Manager (Web Audio)
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Sound = (function () {
  let ctx = null;
  let enabled = true;
  let volume = 0.7;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', gainScale = 0.25, delay = 0) {
    const audio = ensureContext();
    if (!audio || !enabled) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.001, volume * gainScale);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function click() {
    playTone(620, 0.06, 'triangle', 0.16);
  }

  function tripodPlace() {
    playTone(130, 0.14, 'triangle', 0.35);
    playTone(90, 0.18, 'sine', 0.3, 0.04);
  }

  function adjust() {
    playTone(440, 0.045, 'sine', 0.1);
  }

  function lock() {
    playTone(784, 0.08, 'sine', 0.22);
    playTone(1046.5, 0.12, 'sine', 0.24, 0.07);
  }

  function success() {
    playTone(523.25, 0.1, 'triangle', 0.22);
    playTone(659.25, 0.1, 'triangle', 0.22, 0.08);
    playTone(783.99, 0.16, 'triangle', 0.24, 0.16);
  }

  function error() {
    playTone(210, 0.14, 'sawtooth', 0.18);
    playTone(165, 0.2, 'sawtooth', 0.18, 0.1);
  }

  function levelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.2, 'triangle', 0.25, idx * 0.1);
    });
  }

  function setEnabled(val) {
    enabled = Boolean(val);
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val)));
  }

  return {
    click,
    tripodPlace,
    adjust,
    lock,
    success,
    error,
    levelComplete,
    setEnabled,
    setVolume
  };
})();
