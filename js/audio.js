class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _playNoise({ duration = 0.1, freq = 1200, type = 'bandpass', q = 1, gain = 0.4, endFreq = null }) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  _playTone({ type = 'sine', startFreq = 440, endFreq = 220, duration = 0.1, gain = 0.25, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShot(weaponId) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    switch (weaponId) {
      case 'm4':
        this._playNoise({ duration: 0.09, freq: 1450, endFreq: 320, type: 'bandpass', q: 0.9, gain: 0.55 });
        this._playTone({ type: 'sawtooth', startFreq: 180, endFreq: 55, duration: 0.08, gain: 0.26 });
        break;
      case 'tactical':
        this._playNoise({ duration: 0.07, freq: 2100, endFreq: 600, type: 'bandpass', q: 1.4, gain: 0.42 });
        this._playTone({ type: 'triangle', startFreq: 250, endFreq: 80, duration: 0.06, gain: 0.2 });
        break;
      case 'shotgun':
        this._playNoise({ duration: 0.24, freq: 900, endFreq: 140, type: 'lowpass', q: 0.8, gain: 0.85 });
        this._playTone({ type: 'sawtooth', startFreq: 130, endFreq: 35, duration: 0.22, gain: 0.42 });
        break;
      case 'plasma':
        this._playTone({ type: 'sawtooth', startFreq: 920, endFreq: 120, duration: 0.26, gain: 0.34 });
        this._playTone({ type: 'sine', startFreq: 1580, endFreq: 260, duration: 0.24, gain: 0.22 });
        this._playNoise({ duration: 0.14, freq: 3200, endFreq: 500, type: 'bandpass', q: 1.8, gain: 0.24 });
        break;
      case 'smg':
        this._playNoise({ duration: 0.055, freq: 1900, endFreq: 500, type: 'bandpass', q: 1.1, gain: 0.36 });
        this._playTone({ type: 'square', startFreq: 210, endFreq: 75, duration: 0.045, gain: 0.14 });
        break;
      default: // pistol
        this._playNoise({ duration: 0.08, freq: 1650, endFreq: 420, type: 'bandpass', q: 1.2, gain: 0.42 });
        this._playTone({ type: 'triangle', startFreq: 240, endFreq: 68, duration: 0.07, gain: 0.2 });
        break;
    }
  }

  playEnemyShot(distance = 12, isHeavy = false) {
    if (!this.ctx || this.muted) return;
    const vol = Math.max(0.04, Math.min(0.32, 4.2 / (distance + 6)));
    this._playNoise({
      duration: isHeavy ? 0.18 : 0.08,
      freq: isHeavy ? 680 : 1200,
      endFreq: 180,
      type: 'lowpass',
      gain: vol * (isHeavy ? 1.4 : 0.9),
    });
    if (isHeavy) {
      this._playTone({ type: 'sawtooth', startFreq: 160, endFreq: 45, duration: 0.16, gain: vol * 0.7 });
    }
  }

  playHit(isCrit = false) {
    if (!this.ctx || this.muted) return;
    this._playTone({
      type: isCrit ? 'triangle' : 'sine',
      startFreq: isCrit ? 1260 : 880,
      endFreq: isCrit ? 1680 : 620,
      duration: isCrit ? 0.08 : 0.045,
      gain: isCrit ? 0.28 : 0.16,
    });
  }

  playKill() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'triangle', startFreq: 520, endFreq: 780, duration: 0.08, gain: 0.2 });
    this._playTone({ type: 'sine', startFreq: 780, endFreq: 1040, duration: 0.12, gain: 0.18, delay: 0.06 });
  }

  playReload() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'square', startFreq: 320, endFreq: 180, duration: 0.05, gain: 0.1 });
    this._playTone({ type: 'square', startFreq: 480, endFreq: 680, duration: 0.06, gain: 0.1, delay: 0.26 });
  }

  playReloadDone() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'triangle', startFreq: 620, endFreq: 900, duration: 0.07, gain: 0.16 });
  }

  playEmpty() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'square', startFreq: 900, endFreq: 500, duration: 0.03, gain: 0.08 });
  }

  playFootstep(sprinting = false) {
    if (!this.ctx || this.muted) return;
    this._playNoise({
      duration: 0.05,
      freq: sprinting ? 360 : 260,
      type: 'lowpass',
      gain: sprinting ? 0.16 : 0.09,
    });
  }

  playPlayerDamage() {
    if (!this.ctx || this.muted) return;
    this._playNoise({ duration: 0.12, freq: 520, endFreq: 140, type: 'lowpass', gain: 0.32 });
    this._playTone({ type: 'sawtooth', startFreq: 140, endFreq: 50, duration: 0.14, gain: 0.22 });
  }

  playExplosion() {
    if (!this.ctx || this.muted) return;
    this._playNoise({ duration: 0.65, freq: 480, endFreq: 60, type: 'lowpass', gain: 0.95 });
    this._playTone({ type: 'sine', startFreq: 110, endFreq: 26, duration: 0.55, gain: 0.65 });
  }

  playInteractTick(progress = 0) {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'sine', startFreq: 420 + progress * 480, endFreq: 460 + progress * 480, duration: 0.055, gain: 0.14 });
  }

  playObjectiveDone() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'triangle', startFreq: 523, endFreq: 523, duration: 0.12, gain: 0.22, delay: 0 });
    this._playTone({ type: 'triangle', startFreq: 659, endFreq: 659, duration: 0.12, gain: 0.22, delay: 0.1 });
    this._playTone({ type: 'triangle', startFreq: 784, endFreq: 784, duration: 0.22, gain: 0.26, delay: 0.2 });
  }

  playPickup() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'sine', startFreq: 580, endFreq: 980, duration: 0.14, gain: 0.2 });
  }

  playScan() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'sine', startFreq: 260, endFreq: 1200, duration: 0.45, gain: 0.18 });
  }

  playWaveHorn() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'sawtooth', startFreq: 165, endFreq: 125, duration: 0.6, gain: 0.2 });
    this._playTone({ type: 'sawtooth', startFreq: 220, endFreq: 165, duration: 0.6, gain: 0.12, delay: 0.05 });
  }

  playTimerBeep(urgent = false) {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'square', startFreq: urgent ? 1100 : 760, endFreq: urgent ? 950 : 720, duration: 0.06, gain: urgent ? 0.14 : 0.07 });
  }

  playRewardSelect() {
    if (!this.ctx || this.muted) return;
    this._playTone({ type: 'triangle', startFreq: 440, endFreq: 880, duration: 0.15, gain: 0.24 });
    this._playTone({ type: 'triangle', startFreq: 660, endFreq: 1320, duration: 0.2, gain: 0.2, delay: 0.08 });
  }
}

export const sound = new SoundEngine();
