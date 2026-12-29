import type { ArenaThemeId, GameScreen } from './types';

export type AmbientRegion = 'crete' | 'olympus' | 'underworld';

interface RegionPalette {
  windLowFreq: number;
  windHighFreq: number;
  windGain: number;
  chords: number[][];
  stringCutoffMin: number;
  stringCutoffMax: number;
  stringGain: number;
  thunderMinMs: number;
  thunderMaxMs: number;
  thunderIntensity: number;
  chimeNotes: number[];
}

const REGION_PALETTES: Record<AmbientRegion, RegionPalette> = {
  // Sunlit Aegean Crete: D Dorian pastoral string swells, gentle sea breeze, soft lyre harmonics
  crete: {
    windLowFreq: 260,
    windHighFreq: 680,
    windGain: 0.045,
    chords: [
      [146.83, 220.0, 293.66, 349.23], // Dm (D3 A3 D4 F4)
      [130.81, 196.0, 293.66, 329.63], // Csus2/add9
      [116.54, 174.61, 261.63, 349.23], // Bbmaj7 open warmth
      [146.83, 220.0, 329.63, 440.0], // Dsus2 sunlit fifths
    ],
    stringCutoffMin: 420,
    stringCutoffMax: 1150,
    stringGain: 0.085,
    thunderMinMs: 14000,
    thunderMaxMs: 24000,
    thunderIntensity: 0.09, // Distant summer horizon rumble
    chimeNotes: [587.33, 659.25, 698.46, 880.0, 1046.5],
  },

  // Mount Olympus & Titan Sky War: Heroic epic D-minor string swells, high mountain wind, dramatic thunder
  olympus: {
    windLowFreq: 340,
    windHighFreq: 1100,
    windGain: 0.065,
    chords: [
      [110.0, 164.81, 220.0, 329.63, 440.0], // Am open heroic brass/string bed
      [146.83, 220.0, 293.66, 349.23, 523.25], // Dm7 soaring
      [116.54, 174.61, 233.08, 349.23, 440.0], // Bbmaj7 dramatic
      [130.81, 196.0, 261.63, 392.0, 493.88], // Cmaj9 majestic cadence
    ],
    stringCutoffMin: 480,
    stringCutoffMax: 1550,
    stringGain: 0.095,
    thunderMinMs: 6500,
    thunderMaxMs: 13500,
    thunderIntensity: 0.22, // Strong Olympian thunder cracks & rolling rumbles
    chimeNotes: [440.0, 523.25, 587.33, 659.25, 783.99],
  },

  // Tartarus & Underworld: Deep A-Phrygian sub-cello swells, subterranean wind, cavern thunder quakes
  underworld: {
    windLowFreq: 130,
    windHighFreq: 390,
    windGain: 0.075,
    chords: [
      [82.41, 123.47, 164.81, 246.94], // E2 dark fifth drone
      [87.31, 130.81, 174.61, 246.94], // F/E Phrygian tension
      [73.42, 110.0, 164.81, 220.0], // Dm/D2 deep abyssal
      [82.41, 130.81, 196.0, 261.63], // Dark mournful cello swell
    ],
    stringCutoffMin: 210,
    stringCutoffMax: 680,
    stringGain: 0.09,
    thunderMinMs: 8000,
    thunderMaxMs: 15000,
    thunderIntensity: 0.19, // Deep subterranean quake-thunder
    chimeNotes: [220.0, 246.94, 261.63, 329.63, 349.23],
  },
};

export function resolveAmbientRegion(
  screen: GameScreen,
  theme?: ArenaThemeId
): AmbientRegion {
  if (screen === 'OLYMPUS' || screen === 'PANTHEON') return 'olympus';

  if ((screen === 'COMBAT' || screen === 'DIALOGUE') && theme) {
    if (
      theme === 'othrys' ||
      theme === 'thessaly' ||
      theme === 'arima' ||
      theme === 'casius'
    ) {
      return 'olympus';
    }
    if (
      theme === 'tartarus' ||
      theme === 'styx' ||
      theme === 'underworld' ||
      theme === 'labyrinth' ||
      theme === 'lerna'
    ) {
      return 'underworld';
    }
    return 'crete';
  }

  return 'crete';
}

class AmbientSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous wind/atmosphere bed nodes
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private windLfoGain: GainNode | null = null;

  private region: AmbientRegion = 'crete';
  private muted = false;
  private ducked = false;
  private combatActive = false;
  private unlocked = false;

  private chordIndex = 0;
  private swellTimer: number | null = null;
  private thunderTimer: number | null = null;
  private chimeTimer: number | null = null;

  public bindGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const onGesture = () => {
      this.unlocked = true;
      if (!this.muted) {
        this.ensureStarted();
      }
    };
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted && this.unlocked && !this.ctx) {
      this.ensureStarted();
      return;
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : this.targetMasterLevel(), now, 0.18);
    if (!muted && this.ctx.state === 'suspended' && this.unlocked) {
      void this.ctx.resume();
    }
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(ducked ? 0.3 : 1.0, now, ducked ? 0.14 : 0.45);
  }

  public setRegion(region: AmbientRegion, inCombat = false): void {
    const regionChanged = this.region !== region;
    const combatChanged = this.combatActive !== inCombat;
    this.region = region;
    this.combatActive = inCombat;

    if (!this.ctx || !this.masterGain) {
      if (this.unlocked && !this.muted) {
        this.ensureStarted();
      }
      return;
    }

    const now = this.ctx.currentTime;
    if (combatChanged && !this.muted) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.targetMasterLevel(), now, 0.4);
    }

    if (regionChanged) {
      this.chordIndex = 0;
      this.applyWindPalette();
      if (!this.muted && this.ctx.state === 'running') {
        this.triggerStringSwell();
        if (region === 'olympus') {
          this.triggerThunder(0.7);
        }
      }
    }
  }

  private targetMasterLevel(): number {
    if (this.muted) return 0;
    return this.combatActive ? 0.14 : 0.2;
  }

  private ensureStarted(): void {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.setupGraph();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          this.startSchedulersIfNeeded();
        });
      } else {
        this.startSchedulersIfNeeded();
      }
    } catch {
      // Ignore blocked audio contexts before user interaction
    }
  }

  private setupGraph(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    this.duckGain = this.ctx.createGain();
    this.duckGain.gain.setValueAtTime(this.ducked ? 0.3 : 1.0, now);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0, now);
    this.masterGain.gain.setTargetAtTime(this.targetMasterLevel(), now, 0.9);

    this.duckGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // 4-second seamless pink-tinted noise buffer for wind & thunder synthesis
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 4;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    // Continuous atmospheric wind bed
    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.Q.setValueAtTime(1.1, now);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.05, now);

    this.windLfo = this.ctx.createOscillator();
    this.windLfo.type = 'sine';
    this.windLfo.frequency.setValueAtTime(0.11, now);

    this.windLfoGain = this.ctx.createGain();
    this.windLfoGain.gain.setValueAtTime(180, now);

    this.windLfo.connect(this.windLfoGain);
    this.windLfoGain.connect(this.windFilter.frequency);

    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.duckGain);

    this.windSource.start(now);
    this.windLfo.start(now);

    this.applyWindPalette();
  }

  private applyWindPalette(): void {
    if (!this.ctx || !this.windFilter || !this.windGain || !this.windLfoGain) return;
    const pal = REGION_PALETTES[this.region];
    const now = this.ctx.currentTime;
    const mid = (pal.windLowFreq + pal.windHighFreq) * 0.5;
    const span = (pal.windHighFreq - pal.windLowFreq) * 0.5;

    this.windFilter.frequency.setTargetAtTime(mid, now, 0.8);
    this.windLfoGain.gain.setTargetAtTime(span, now, 0.8);
    this.windGain.gain.setTargetAtTime(pal.windGain, now, 0.8);
  }

  private startSchedulersIfNeeded(): void {
    if (this.swellTimer === null) {
      this.triggerStringSwell();
      this.swellTimer = window.setInterval(() => {
        if (!this.muted && this.ctx?.state === 'running') {
          this.triggerStringSwell();
        }
      }, 6800);
    }

    if (this.thunderTimer === null) {
      this.scheduleNextThunder();
    }

    if (this.chimeTimer === null) {
      this.scheduleNextChime();
    }
  }

  private triggerStringSwell(): void {
    if (!this.ctx || !this.duckGain || this.muted) return;
    const pal = REGION_PALETTES[this.region];
    const chord = pal.chords[this.chordIndex % pal.chords.length];
    this.chordIndex = (this.chordIndex + 1) % pal.chords.length;

    const now = this.ctx.currentTime;
    const attack = 2.6;
    const hold = 2.2;
    const release = 3.4;
    const total = attack + hold + release;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(pal.stringCutoffMin, now);
    filter.frequency.linearRampToValueAtTime(pal.stringCutoffMax, now + attack + 0.8);
    filter.frequency.exponentialRampToValueAtTime(pal.stringCutoffMin, now + total);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(pal.stringGain, now + attack);
    chordGain.gain.setValueAtTime(pal.stringGain * 0.85, now + attack + hold);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + total);

    filter.connect(chordGain);
    chordGain.connect(this.duckGain);

    // Dual detuned string ensemble oscillators per chord tone for lush orchestral chorus
    chord.forEach((freq, idx) => {
      const voiceGain = this.ctx!.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.36 : 0.22, now);
      voiceGain.connect(filter);

      [-7, 6].forEach((detuneCents, pairIdx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = pairIdx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detuneCents, now);
        osc.connect(voiceGain);
        osc.start(now);
        osc.stop(now + total + 0.1);
      });
    });
  }

  private scheduleNextThunder(): void {
    const pal = REGION_PALETTES[this.region];
    const delay =
      pal.thunderMinMs + Math.random() * (pal.thunderMaxMs - pal.thunderMinMs);
    this.thunderTimer = window.setTimeout(() => {
      if (!this.muted && this.ctx?.state === 'running') {
        this.triggerThunder(1.0);
      }
      this.scheduleNextThunder();
    }, delay);
  }

  private triggerThunder(scale = 1): void {
    if (!this.ctx || !this.duckGain || !this.noiseBuffer || this.muted) return;
    const pal = REGION_PALETTES[this.region];
    const now = this.ctx.currentTime;
    const duration = this.region === 'olympus' ? 3.8 : 4.2;

    // Distant rumbling noise body
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.region === 'olympus' ? 420 : 190, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + duration);

    const gain = this.ctx.createGain();
    const peak = pal.thunderIntensity * scale;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.18);
    // Double rumble crest like echoing cloud/mountain thunder
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, now + 0.9);
    gain.gain.linearRampToValueAtTime(peak * 0.72, now + 1.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.duckGain);

    src.start(now, Math.random() * 1.5);
    src.stop(now + duration + 0.1);
  }

  private scheduleNextChime(): void {
    const delay = 4200 + Math.random() * 5200;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.muted && this.ctx?.state === 'running') {
        this.triggerHarmonicChime();
      }
      this.scheduleNextChime();
    }, delay);
  }

  private triggerHarmonicChime(): void {
    if (!this.ctx || !this.duckGain || this.muted) return;
    const pal = REGION_PALETTES[this.region];
    const freq = pal.chimeNotes[Math.floor(Math.random() * pal.chimeNotes.length)];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.region === 'crete' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const peak = this.region === 'crete' ? 0.035 : 0.025;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(gain);
    gain.connect(this.duckGain);
    osc.start(now);
    osc.stop(now + 2.45);
  }
}

export const ambient = new AmbientSoundscape();
