const LEGACY_MUTE_STORAGE_KEY = 'pitchpro_sfx_muted_v1';
const AUDIO_SETTINGS_STORAGE_KEY = 'pitchpro_audio_settings_v1';

export type BgmMode = 'none' | 'ambient' | 'matchday' | 'key_moment';
export type WhistleKind = 'kickoff' | 'halftime' | 'fulltime' | 'foul';

export interface AudioSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

export interface AudioStateSnapshot extends AudioSettings {
  bgmMode: BgmMode;
  lateGame: boolean;
  unlocked: boolean;
  muted: boolean;
}

const DEFAULT_SETTINGS: AudioSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.5,
  sfxVolume: 0.75,
};

function clampUnit(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

function readInitialSettings(): AudioSettings {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return {
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
        sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
        bgmVolume:
          typeof parsed.bgmVolume === 'number' ? clampUnit(parsed.bgmVolume) : DEFAULT_SETTINGS.bgmVolume,
        sfxVolume:
          typeof parsed.sfxVolume === 'number' ? clampUnit(parsed.sfxVolume) : DEFAULT_SETTINGS.sfxVolume,
      };
    }
    const legacyMuted = window.localStorage.getItem(LEGACY_MUTE_STORAGE_KEY) === 'true';
    if (legacyMuted) {
      return {
        bgmEnabled: false,
        sfxEnabled: false,
        bgmVolume: DEFAULT_SETTINGS.bgmVolume,
        sfxVolume: DEFAULT_SETTINGS.sfxVolume,
      };
    }
  } catch {
    // Ignore storage quota or JSON parse errors
  }
  return { ...DEFAULT_SETTINGS };
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private tensionGain: GainNode | null = null;
  private crowdFilterA: BiquadFilterNode | null = null;
  private crowdFilterB: BiquadFilterNode | null = null;
  private crowdLoopStarted = false;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings = readInitialSettings();
  private _bgmMode: BgmMode = 'ambient';
  private _lateGame = false;
  private _unlocked = false;
  private _tabHidden = false;
  private listeners = new Set<() => void>();

  private ambientTimer: number | null = null;
  private ambientStep = 0;
  private tensionTimer: number | null = null;
  private tensionStep = 0;
  private unlockListenersBound = false;

  constructor() {
    this.bindGlobalUnlockListeners();
  }

  private bindGlobalUnlockListeners() {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;

    const onFirstGesture = () => {
      if (this._unlocked) return;
      this.unlock();
      if (this._unlocked) {
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
        window.removeEventListener('touchstart', onFirstGesture, true);
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this._tabHidden = document.visibilityState === 'hidden';
        this.syncBgmPlayback();
      });
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore subscriber error
      }
    });
  }

  private persistSettings() {
    try {
      if (typeof window === 'undefined') return;
      window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      const allMuted = !this.settings.bgmEnabled && !this.settings.sfxEnabled;
      window.localStorage.setItem(LEGACY_MUTE_STORAGE_KEY, allMuted ? 'true' : 'false');
    } catch {
      // Ignore storage quota errors
    }
  }

  public getSnapshot(): AudioStateSnapshot {
    return {
      ...this.settings,
      bgmMode: this._bgmMode,
      lateGame: this._lateGame,
      unlocked: this._unlocked,
      muted: !this.settings.bgmEnabled && !this.settings.sfxEnabled,
    };
  }

  public get muted(): boolean {
    return !this.settings.bgmEnabled && !this.settings.sfxEnabled;
  }

  public set muted(value: boolean) {
    this.settings.bgmEnabled = !value;
    this.settings.sfxEnabled = !value;
    this.persistSettings();
    if (!value) this.unlock();
    this.updateBusGains();
    this.syncBgmPlayback();
    this.emit();
  }

  public get bgmEnabled(): boolean {
    return this.settings.bgmEnabled;
  }

  public setBgmEnabled(enabled: boolean) {
    if (this.settings.bgmEnabled === enabled) return;
    this.settings.bgmEnabled = enabled;
    this.persistSettings();
    if (enabled) this.unlock();
    this.updateBusGains();
    this.syncBgmPlayback();
    this.emit();
  }

  public get sfxEnabled(): boolean {
    return this.settings.sfxEnabled;
  }

  public setSfxEnabled(enabled: boolean) {
    if (this.settings.sfxEnabled === enabled) return;
    this.settings.sfxEnabled = enabled;
    this.persistSettings();
    if (enabled) this.unlock();
    this.updateBusGains();
    this.emit();
  }

  public setBgmVolume(volume: number) {
    this.settings.bgmVolume = clampUnit(volume);
    if (this.settings.bgmVolume > 0 && !this.settings.bgmEnabled) {
      this.settings.bgmEnabled = true;
    }
    this.persistSettings();
    this.unlock();
    this.updateBusGains();
    this.syncBgmPlayback();
    this.emit();
  }

  public setSfxVolume(volume: number) {
    this.settings.sfxVolume = clampUnit(volume);
    if (this.settings.sfxVolume > 0 && !this.settings.sfxEnabled) {
      this.settings.sfxEnabled = true;
    }
    this.persistSettings();
    this.unlock();
    this.updateBusGains();
    this.emit();
  }

  public setBgmMode(mode: BgmMode) {
    if (this._bgmMode === mode) return;
    const prevMode = this._bgmMode;
    this._bgmMode = mode;
    if (mode === 'ambient' || mode === 'none') {
      this._lateGame = false;
    }
    if (prevMode !== mode) {
      this.stopTensionLoop();
    }
    this.syncBgmPlayback();
    this.emit();
  }

  public setLateGameIntensity(lateGame: boolean) {
    if (this._lateGame === lateGame) return;
    this._lateGame = lateGame;
    this.syncBgmPlayback();
    this.emit();
  }

  public unlock() {
    const ctx = this.initAudioGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!this._unlocked) {
            this._unlocked = true;
            this.updateBusGains();
            this.syncBgmPlayback();
            this.emit();
          }
        })
        .catch(() => {});
    }
    if (ctx.state === 'running' && !this._unlocked) {
      this._unlocked = true;
      this.updateBusGains();
      this.syncBgmPlayback();
      this.emit();
    } else if (!this._unlocked) {
      // Mark unlocked optimistically after user gesture so scheduled nodes play once resume settles
      this._unlocked = true;
      this.updateBusGains();
      this.syncBgmPlayback();
      this.emit();
    }
  }

  private initAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);
      compressor.connect(ctx.destination);
      this.compressor = compressor;

      const bgmBus = ctx.createGain();
      bgmBus.gain.setValueAtTime(
        this.settings.bgmEnabled ? this.settings.bgmVolume * 0.42 : 0,
        ctx.currentTime
      );
      bgmBus.connect(compressor);
      this.bgmBus = bgmBus;

      const sfxBus = ctx.createGain();
      sfxBus.gain.setValueAtTime(
        this.settings.sfxEnabled ? this.settings.sfxVolume : 0,
        ctx.currentTime
      );
      sfxBus.connect(compressor);
      this.sfxBus = sfxBus;

      const ambientGain = ctx.createGain();
      ambientGain.gain.setValueAtTime(0, ctx.currentTime);
      ambientGain.connect(bgmBus);
      this.ambientGain = ambientGain;

      const crowdGain = ctx.createGain();
      crowdGain.gain.setValueAtTime(0, ctx.currentTime);
      crowdGain.connect(bgmBus);
      this.crowdGain = crowdGain;

      const tensionGain = ctx.createGain();
      tensionGain.gain.setValueAtTime(0, ctx.currentTime);
      tensionGain.connect(bgmBus);
      this.tensionGain = tensionGain;

      this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 4.0);
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, pink * 0.11));
    }
    // Crossfade start/end 0.05s for clickless looping
    const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.05), Math.floor(length / 8));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      const mixed = data[i] * t + data[tailIdx] * (1 - t);
      data[i] = mixed;
      data[tailIdx] = mixed;
    }
    return buffer;
  }

  private updateBusGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.bgmBus) {
      const targetBgm = this.settings.bgmEnabled && !this._tabHidden ? this.settings.bgmVolume * 0.42 : 0;
      this.bgmBus.gain.setTargetAtTime(targetBgm, now, 0.08);
    }
    if (this.sfxBus) {
      const targetSfx = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
      this.sfxBus.gain.setTargetAtTime(targetSfx, now, 0.03);
    }
  }

  private ensureSfxContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.settings.sfxEnabled || typeof window === 'undefined') return null;
    const ctx = this.initAudioGraph();
    if (!ctx || !this.sfxBus) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this._unlocked) {
      this._unlocked = true;
      this.emit();
    }
    return { ctx, out: this.sfxBus };
  }

  private ensureCrowdLoopRunning() {
    if (this.crowdLoopStarted || !this.ctx || !this.crowdGain || !this.noiseBuffer) return;
    this.crowdLoopStarted = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Warm low stadium murmur bed
    const srcA = ctx.createBufferSource();
    srcA.buffer = this.noiseBuffer;
    srcA.loop = true;
    const filterA = ctx.createBiquadFilter();
    filterA.type = 'lowpass';
    filterA.frequency.setValueAtTime(340, now);
    filterA.Q.setValueAtTime(0.7, now);
    const gainA = ctx.createGain();
    gainA.gain.setValueAtTime(0.55, now);
    srcA.connect(filterA);
    filterA.connect(gainA);
    gainA.connect(this.crowdGain);
    srcA.start(now);
    this.crowdFilterA = filterA;

    // Mid-band cheering/crowd air bed with gentle organic LFO swell
    const srcB = ctx.createBufferSource();
    srcB.buffer = this.noiseBuffer;
    srcB.loop = true;
    const filterB = ctx.createBiquadFilter();
    filterB.type = 'bandpass';
    filterB.frequency.setValueAtTime(820, now);
    filterB.Q.setValueAtTime(1.1, now);
    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.24, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.18, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.09, now);
    lfo.connect(lfoGain);
    lfoGain.connect(gainB.gain);
    lfo.start(now);

    srcB.connect(filterB);
    filterB.connect(gainB);
    gainB.connect(this.crowdGain);
    srcB.start(now + 0.7);
    this.crowdFilterB = filterB;
  }

  private syncBgmPlayback() {
    const shouldPlay =
      this.settings.bgmEnabled && this._unlocked && !this._tabHidden && this._bgmMode !== 'none';

    if (!this.ctx || !this.ambientGain || !this.crowdGain || !this.tensionGain) {
      if (!shouldPlay) {
        this.stopAmbientLoop();
        this.stopTensionLoop();
      }
      return;
    }

    const now = this.ctx.currentTime;
    this.updateBusGains();

    if (!shouldPlay) {
      this.ambientGain.gain.setTargetAtTime(0, now, 0.14);
      this.crowdGain.gain.setTargetAtTime(0, now, 0.14);
      this.tensionGain.gain.setTargetAtTime(0, now, 0.12);
      this.stopAmbientLoop();
      this.stopTensionLoop();
      return;
    }

    if (this._bgmMode === 'ambient') {
      this.crowdGain.gain.setTargetAtTime(0, now, 0.2);
      this.tensionGain.gain.setTargetAtTime(0, now, 0.12);
      this.stopTensionLoop();
      this.ambientGain.gain.setTargetAtTime(0.78, now, 0.22);
      this.startAmbientLoop();
      return;
    }

    // Matchday or Key Moment mode
    this.stopAmbientLoop();
    this.ambientGain.gain.setTargetAtTime(0, now, 0.2);
    this.ensureCrowdLoopRunning();

    if (this._bgmMode === 'matchday') {
      this.crowdGain.gain.setTargetAtTime(this._lateGame ? 0.52 : 0.36, now, 0.25);
      if (this.crowdFilterA) {
        this.crowdFilterA.frequency.setTargetAtTime(this._lateGame ? 420 : 350, now, 0.28);
      }
      if (this.crowdFilterB) {
        this.crowdFilterB.frequency.setTargetAtTime(this._lateGame ? 1020 : 820, now, 0.28);
      }
      this.tensionGain.gain.setTargetAtTime(this._lateGame ? 0.72 : 0.48, now, 0.2);
      this.startTensionLoop();
    } else if (this._bgmMode === 'key_moment') {
      this.crowdGain.gain.setTargetAtTime(0.64, now, 0.18);
      if (this.crowdFilterA) this.crowdFilterA.frequency.setTargetAtTime(490, now, 0.2);
      if (this.crowdFilterB) this.crowdFilterB.frequency.setTargetAtTime(1320, now, 0.2);
      this.tensionGain.gain.setTargetAtTime(0.92, now, 0.14);
      this.startTensionLoop();
    }
  }

  private startAmbientLoop() {
    if (this.ambientTimer !== null || typeof window === 'undefined') return;
    // 120 BPM Sports Broadcast Electronic (16th-note step = 125ms)
    this.tickAmbientStep();
    this.ambientTimer = window.setInterval(() => {
      this.tickAmbientStep();
    }, 125);
  }

  private stopAmbientLoop() {
    if (this.ambientTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private tickAmbientStep() {
    if (
      !this.ctx ||
      !this.ambientGain ||
      !this.settings.bgmEnabled ||
      this._bgmMode !== 'ambient' ||
      this._tabHidden
    ) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const step = this.ambientStep % 64; // 4 bars x 16 sixteenth-note steps @ 120 BPM
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // Anthemic Sports Broadcast progression: Em -> C -> G -> D
    const chords: { bass: number; pad: number[]; arp: number[] }[] = [
      { bass: 82.41, pad: [164.81, 246.94, 329.63], arp: [329.63, 392.0, 493.88, 659.25] },
      { bass: 65.41, pad: [130.81, 196.0, 261.63], arp: [261.63, 329.63, 392.0, 523.25] },
      { bass: 98.0, pad: [196.0, 293.66, 392.0], arp: [392.0, 493.88, 587.33, 783.99] },
      { bass: 73.42, pad: [146.83, 220.0, 293.66], arp: [293.66, 369.99, 440.0, 587.33] },
    ];
    const chord = chords[bar];

    // 1. Warm Sports Anthem Synth Pad on beat 1 of each bar
    if (stepInBar === 0) {
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(980, now);
      padFilter.connect(this.ambientGain);

      chord.pad.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.024, now + 0.08);
        g.gain.setValueAtTime(0.02, now + 1.5);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.98);
        osc.connect(g);
        g.connect(padFilter);
        osc.start(now);
        osc.stop(now + 2.02);
      });
    }

    // 2. Crisp 4-on-the-floor Sports Electronic Kick (+ upbeat turnaround on bar 1 & 3)
    if (
      stepInBar === 0 ||
      stepInBar === 4 ||
      stepInBar === 8 ||
      stepInBar === 12 ||
      ((bar === 1 || bar === 3) && stepInBar === 14)
    ) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(116, now);
      kick.frequency.exponentialRampToValueAtTime(43, now + 0.095);
      kGain.gain.setValueAtTime(0.115, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
      kick.connect(kGain);
      kGain.connect(this.ambientGain);
      kick.start(now);
      kick.stop(now + 0.125);
    }

    // 3. Tight Modern Broadcast Clap/Snare on beats 2 & 4
    if (stepInBar === 4 || stepInBar === 12) {
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(190, now);
      body.frequency.exponentialRampToValueAtTime(95, now + 0.06);
      bodyGain.gain.setValueAtTime(0.042, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      body.connect(bodyGain);
      bodyGain.connect(this.ambientGain);
      body.start(now);
      body.stop(now + 0.085);

      if (this.noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1950, now);
        bp.Q.setValueAtTime(1.5, now);
        const sGain = ctx.createGain();
        sGain.gain.setValueAtTime(0.046, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        snap.connect(bp);
        bp.connect(sGain);
        sGain.connect(this.ambientGain);
        snap.start(now, Math.random() * 1.4, 0.09);
      }
    }

    // 4. Crisp Electronic Offbeat & 16th Hi-Hats
    if (
      (stepInBar % 4 === 2 || stepInBar === 7 || stepInBar === 15) &&
      this.noiseBuffer
    ) {
      const isOffbeat = stepInBar % 4 === 2;
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, now);
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(isOffbeat ? 0.024 : 0.011, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(this.ambientGain);
      hat.start(now, Math.random() * 1.6, 0.04);
    }

    // 5. Energetic Driving 8th-Note Octave Synth Bass
    if (stepInBar % 2 === 0) {
      const isOctave = stepInBar % 4 === 2;
      const bassOsc = ctx.createOscillator();
      const bassFilter = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(isOctave ? chord.bass * 2 : chord.bass, now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(isOctave ? 620 : 480, now);
      bassFilter.frequency.exponentialRampToValueAtTime(220, now + 0.16);
      bassGain.gain.setValueAtTime(0.068, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.ambientGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.19);
    }

    // 6. Bright Syncopated Sports Broadcast Pluck Motif
    const pluckSteps = [0, 3, 6, 8, 10, 12, 14];
    const pluckIdx = pluckSteps.indexOf(stepInBar);
    if (pluckIdx !== -1) {
      const noteFreq = chord.arp[(pluckIdx + bar) % chord.arp.length];
      const pluck = ctx.createOscillator();
      const pluckSub = ctx.createOscillator();
      const pFilter = ctx.createBiquadFilter();
      const pGain = ctx.createGain();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(noteFreq, now);
      pluckSub.type = 'sine';
      pluckSub.frequency.setValueAtTime(noteFreq * 2, now);
      pFilter.type = 'lowpass';
      pFilter.frequency.setValueAtTime(2300, now);
      pFilter.frequency.exponentialRampToValueAtTime(850, now + 0.18);
      pGain.gain.setValueAtTime(0.001, now);
      pGain.gain.linearRampToValueAtTime(0.042, now + 0.012);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      pluck.connect(pFilter);
      pluckSub.connect(pFilter);
      pFilter.connect(pGain);
      pGain.connect(this.ambientGain);
      pluck.start(now);
      pluckSub.start(now);
      pluck.stop(now + 0.22);
      pluckSub.stop(now + 0.22);
    }

    this.ambientStep += 1;
  }

  private startTensionLoop() {
    if (this.tensionTimer !== null || typeof window === 'undefined') return;
    // Key Moment = 128 BPM (~117ms per 16th), Matchday Stadium Rock = 124 BPM (~121ms per 16th)
    const intervalMs = this._bgmMode === 'key_moment' ? 117 : 121;
    this.tickTensionStep();
    this.tensionTimer = window.setInterval(() => {
      this.tickTensionStep();
    }, intervalMs);
  }

  private stopTensionLoop() {
    if (this.tensionTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.tensionTimer);
      this.tensionTimer = null;
    }
  }

  private tickTensionStep() {
    if (
      !this.ctx ||
      !this.tensionGain ||
      !this.settings.bgmEnabled ||
      (this._bgmMode !== 'key_moment' && this._bgmMode !== 'matchday') ||
      this._tabHidden
    ) {
      return;
    }

    const ctx = this.ctx;
    const tensionOut = this.tensionGain;
    const now = ctx.currentTime;
    const isKey = this._bgmMode === 'key_moment';
    const isLate = this._lateGame;
    const step = this.tensionStep % 64;
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // Stadium Rock / Adrenaline Chord Progression
    // Matchday: Em -> C -> G -> D | Key Moment: Em -> G -> Am -> B7 tension surge
    const roots = isKey ? [82.41, 98.0, 110.0, 123.47] : [82.41, 65.41, 98.0, 73.42];
    const root = roots[bar];

    // 1. Stadium Stomp / Rock Kick
    const kickHits = isKey
      ? stepInBar === 0 ||
        stepInBar === 3 ||
        stepInBar === 4 ||
        stepInBar === 8 ||
        stepInBar === 11 ||
        stepInBar === 12
      : stepInBar === 0 ||
        stepInBar === 4 ||
        stepInBar === 8 ||
        stepInBar === 12 ||
        (isLate && stepInBar === 14);
    if (kickHits) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'triangle';
      kick.frequency.setValueAtTime(isKey ? 130 : 112, now);
      kick.frequency.exponentialRampToValueAtTime(45, now + 0.1);
      kGain.gain.setValueAtTime(isKey ? 0.15 : isLate ? 0.12 : 0.095, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      kick.connect(kGain);
      kGain.connect(tensionOut);
      kick.start(now);
      kick.stop(now + 0.13);
    }

    // 2. Stadium Rock Snare / Crowd Clap on 4 & 12 (+ late-game snare fill on 14, 15)
    const snareHits =
      stepInBar === 4 ||
      stepInBar === 12 ||
      ((isKey || isLate) && bar === 3 && (stepInBar === 14 || stepInBar === 15));
    if (snareHits && this.noiseBuffer) {
      const snare = ctx.createBufferSource();
      snare.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750, now);
      bp.Q.setValueAtTime(1.1, now);
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(isKey ? 0.08 : 0.052, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      snare.connect(bp);
      bp.connect(sGain);
      sGain.connect(tensionOut);
      snare.start(now, Math.random() * 1.3, 0.12);
    }

    // 3. Driving Palm-Muted Rock Guitar / Synth Bass Chug
    if (isKey || stepInBar % 2 === 0) {
      const bassOsc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bassOsc.type = 'sawtooth';
      const noteFreq =
        isKey && stepInBar % 4 === 2
          ? root * 1.5
          : isKey && stepInBar % 4 === 3
          ? root * 2
          : root;
      bassOsc.frequency.setValueAtTime(noteFreq, now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isKey ? 1050 : isLate ? 780 : 620, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.11);
      bGain.gain.setValueAtTime(isKey ? 0.056 : 0.04, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      bassOsc.connect(filt);
      filt.connect(bGain);
      bGain.connect(tensionOut);
      bassOsc.start(now);
      bassOsc.stop(now + 0.13);
    }

    // 4. Stadium Power-Chord Accent on beat 1 (and high-tension lead riff during Key Moments)
    if (stepInBar === 0 || (isKey && stepInBar === 8)) {
      const powerNotes = [root * 2, root * 3];
      powerNotes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(isKey ? 1900 : 1250, now);
        lpf.frequency.exponentialRampToValueAtTime(600, now + 0.55);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(isKey ? 0.036 : 0.022, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(tensionOut);
        osc.start(now);
        osc.stop(now + 0.6);
      });
    }

    if (isKey && stepInBar % 2 === 1) {
      const leadScale = [329.63, 392.0, 440.0, 493.88, 587.33, 659.25];
      const freq = leadScale[(step + bar * 2) % leadScale.length];
      const lead = ctx.createOscillator();
      const lGain = ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(freq, now);
      lGain.gain.setValueAtTime(0.028, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      lead.connect(lGain);
      lGain.connect(tensionOut);
      lead.start(now);
      lead.stop(now + 0.11);
    }

    this.tensionStep += 1;
  }

  // ==================== SOUND EFFECTS (SFX) ====================

  public playTap() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playDayAdvance() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [440, 587.33];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playTrainSuccess() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playRecovery() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const notes = [392.0, 493.88, 587.33];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.075;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playInjury() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.26);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playObjectiveComplete() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.06;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  private triggerWhistleBlast(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    baseFreq = 2850,
    peakGain = 0.095
  ) {
    const carrier = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const peaLfo = ctx.createOscillator();
    const peaFreqGain = ctx.createGain();
    const peaAmpGain = ctx.createGain();
    const env = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(baseFreq, startTime);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(baseFreq * 1.03, startTime);

    // Classic rolling-pea trill inside referee whistle (~40 Hz)
    peaLfo.type = 'sine';
    peaLfo.frequency.setValueAtTime(42, startTime);
    peaFreqGain.gain.setValueAtTime(135, startTime);
    peaAmpGain.gain.setValueAtTime(peakGain * 0.22, startTime);

    peaLfo.connect(peaFreqGain);
    peaFreqGain.connect(carrier.frequency);
    peaFreqGain.connect(harm.frequency);

    env.gain.setValueAtTime(0.001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    env.gain.setValueAtTime(peakGain * 0.9, startTime + Math.max(0.04, duration - 0.05));
    env.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    peaLfo.connect(peaAmpGain);
    peaAmpGain.connect(env.gain);

    carrier.connect(env);
    harm.connect(env);
    env.connect(out);

    // Subtle airy breath hiss
    if (this.noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(baseFreq, startTime);
      bp.Q.setValueAtTime(3.2, startTime);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.001, startTime);
      airGain.gain.linearRampToValueAtTime(peakGain * 0.35, startTime + 0.02);
      airGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      air.connect(bp);
      bp.connect(airGain);
      airGain.connect(out);
      air.start(startTime, Math.random() * 1.2, duration + 0.02);
    }

    carrier.start(startTime);
    harm.start(startTime);
    peaLfo.start(startTime);
    carrier.stop(startTime + duration + 0.02);
    harm.stop(startTime + duration + 0.02);
    peaLfo.stop(startTime + duration + 0.02);
  }

  public playWhistle(kind: WhistleKind = 'kickoff') {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'halftime') {
      this.triggerWhistleBlast(ctx, out, now, 0.2, 2860, 0.09);
      this.triggerWhistleBlast(ctx, out, now + 0.3, 0.42, 2800, 0.095);
      return;
    }
    if (kind === 'fulltime') {
      this.triggerWhistleBlast(ctx, out, now, 0.17, 2860, 0.09);
      this.triggerWhistleBlast(ctx, out, now + 0.26, 0.17, 2860, 0.09);
      this.triggerWhistleBlast(ctx, out, now + 0.52, 0.56, 2790, 0.1);
      return;
    }
    if (kind === 'foul') {
      this.triggerWhistleBlast(ctx, out, now, 0.28, 3020, 0.1);
      return;
    }
    this.triggerWhistleBlast(ctx, out, now, 0.32, 2850, 0.095);
  }

  public playRefFoulWhistle() {
    this.playWhistle('foul');
  }

  public playGoal() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // 1. Ball hitting the back of the net (thump + nylon swish)
    const netThump = ctx.createOscillator();
    const netThumpGain = ctx.createGain();
    netThump.type = 'sine';
    netThump.frequency.setValueAtTime(125, now);
    netThump.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    netThumpGain.gain.setValueAtTime(0.22, now);
    netThumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    netThump.connect(netThumpGain);
    netThumpGain.connect(out);
    netThump.start(now);
    netThump.stop(now + 0.17);

    if (this.noiseBuffer) {
      // Crisp nylon net swish
      const swish = ctx.createBufferSource();
      swish.buffer = this.noiseBuffer;
      const swishFilter = ctx.createBiquadFilter();
      swishFilter.type = 'bandpass';
      swishFilter.frequency.setValueAtTime(2100, now);
      swishFilter.frequency.exponentialRampToValueAtTime(850, now + 0.22);
      swishFilter.Q.setValueAtTime(1.4, now);
      const swishGain = ctx.createGain();
      swishGain.gain.setValueAtTime(0.16, now);
      swishGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      swish.connect(swishFilter);
      swishFilter.connect(swishGain);
      swishGain.connect(out);
      swish.start(now, 0.2, 0.26);

      // 2. Massive stadium crowd roar cheer
      const roar = ctx.createBufferSource();
      roar.buffer = this.noiseBuffer;
      const roarLow = ctx.createBiquadFilter();
      roarLow.type = 'bandpass';
      roarLow.frequency.setValueAtTime(680, now);
      roarLow.frequency.linearRampToValueAtTime(980, now + 0.35);
      roarLow.Q.setValueAtTime(0.85, now);
      const roarGain = ctx.createGain();
      roarGain.gain.setValueAtTime(0.001, now);
      roarGain.gain.linearRampToValueAtTime(0.32, now + 0.12);
      roarGain.gain.setValueAtTime(0.28, now + 0.65);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      roar.connect(roarLow);
      roarLow.connect(roarGain);
      roarGain.connect(out);
      roar.start(now, 0.5, 1.9);
    }

    // 3. Celebratory chord chime
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + 0.04 + i * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playMiss() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Crowd "oooooh!" gasp/groan sweeping downward
    if (this.noiseBuffer) {
      const groan = ctx.createBufferSource();
      groan.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, now);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.88);
      bp.Q.setValueAtTime(2.0, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      groan.connect(bp);
      bp.connect(g);
      g.connect(out);
      groan.start(now, 0.8, 0.95);
    }

    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(165, now);
    thud.frequency.exponentialRampToValueAtTime(88, now + 0.16);
    tGain.gain.setValueAtTime(0.075, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(tGain);
    tGain.connect(out);
    thud.start(now);
    thud.stop(now + 0.19);
  }

  public playOppGoal() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Net thump + crowd groan
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(120, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    tGain.gain.setValueAtTime(0.16, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(tGain);
    tGain.connect(out);
    thud.start(now);
    thud.stop(now + 0.17);

    if (this.noiseBuffer) {
      const sigh = ctx.createBufferSource();
      sigh.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.95);
      bp.Q.setValueAtTime(1.4, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.2, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      sigh.connect(bp);
      bp.connect(g);
      g.connect(out);
      sigh.start(now, 1.1, 1.05);
    }
  }

  public playFanfare() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(2400, now);
    lpf.frequency.exponentialRampToValueAtTime(1350, now + 1.35);
    lpf.connect(out);

    // Triumphant arpeggiated fanfare: G4 -> C5 -> E5 -> G5 -> C6 chord
    const sequence = [
      { freq: 392.0, offset: 0.0, dur: 0.14, peak: 0.075 },
      { freq: 523.25, offset: 0.11, dur: 0.14, peak: 0.08 },
      { freq: 659.25, offset: 0.22, dur: 0.14, peak: 0.085 },
      { freq: 783.99, offset: 0.34, dur: 0.2, peak: 0.09 },
    ];
    sequence.forEach((step) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + step.offset;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(step.freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(step.peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + step.dur);
      osc.connect(g);
      g.connect(lpf);
      osc.start(t);
      osc.stop(t + step.dur + 0.02);
    });

    // Final sustained championship chord (C5 + E5 + G5 + C6)
    const finalChord = [523.25, 659.25, 783.99, 1046.5];
    finalChord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + 0.48;
      osc.type = idx === 3 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(g);
      g.connect(lpf);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playSign() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.06;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playKick() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.085);

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350, now);
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.055, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      snap.connect(bp);
      bp.connect(sGain);
      sGain.connect(out);
      snap.start(now, 0.3, 0.03);
    }
  }

  public playFoul() {
    const audio = this.ensureSfxContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.14);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const sfx = new SoundEngine();
