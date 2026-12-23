/**
 * Procedural Web Audio API luxury music-box & holiday chime synthesizer.
 * Plays a gentle, warm arrangement of "Silent Night" and "We Wish You a Merry Christmas"
 * with soft bell overtones and a synthesized convolution reverb tail.
 */

interface NoteEvent {
  freq: number;
  dur: number;
  gain?: number;
  harmony?: number;
}

const NOTE: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  REST: 0,
};

// Gentle celesta arrangement inspired by "Silent Night" (6/8 lullaby feel)
const MELODY: NoteEvent[] = [
  { freq: NOTE.G4, dur: 0.72, harmony: NOTE.C4 },
  { freq: NOTE.A4, dur: 0.24 },
  { freq: NOTE.G4, dur: 0.48 },
  { freq: NOTE.E4, dur: 1.38, harmony: NOTE.C4 },

  { freq: NOTE.G4, dur: 0.72, harmony: NOTE.C4 },
  { freq: NOTE.A4, dur: 0.24 },
  { freq: NOTE.G4, dur: 0.48 },
  { freq: NOTE.E4, dur: 1.38, harmony: NOTE.G4 / 2 },

  { freq: NOTE.D5, dur: 0.96, harmony: NOTE.G4 },
  { freq: NOTE.D5, dur: 0.48 },
  { freq: NOTE.B4, dur: 1.38, harmony: NOTE.G4 },

  { freq: NOTE.C5, dur: 0.96, harmony: NOTE.E4 },
  { freq: NOTE.C5, dur: 0.48 },
  { freq: NOTE.G4, dur: 1.38, harmony: NOTE.E4 },

  { freq: NOTE.A4, dur: 0.96, harmony: NOTE.F4 },
  { freq: NOTE.A4, dur: 0.48 },
  { freq: NOTE.C5, dur: 0.72, harmony: NOTE.F4 },
  { freq: NOTE.B4, dur: 0.24 },
  { freq: NOTE.A4, dur: 0.48 },

  { freq: NOTE.G4, dur: 0.72, harmony: NOTE.E4 },
  { freq: NOTE.A4, dur: 0.24 },
  { freq: NOTE.G4, dur: 0.48 },
  { freq: NOTE.E4, dur: 1.38, harmony: NOTE.C4 },

  { freq: NOTE.D5, dur: 0.96, harmony: NOTE.F4 },
  { freq: NOTE.D5, dur: 0.48 },
  { freq: NOTE.F5, dur: 0.72, harmony: NOTE.B4 },
  { freq: NOTE.D5, dur: 0.24 },
  { freq: NOTE.B4, dur: 0.48 },

  { freq: NOTE.C5, dur: 1.44, harmony: NOTE.E4 },
  { freq: NOTE.E5, dur: 1.44, harmony: NOTE.G4 },

  { freq: NOTE.C5, dur: 0.72, harmony: NOTE.E4 },
  { freq: NOTE.G4, dur: 0.24 },
  { freq: NOTE.E4, dur: 0.48 },
  { freq: NOTE.G4, dur: 0.72, harmony: NOTE.D4 },
  { freq: NOTE.F4, dur: 0.24 },
  { freq: NOTE.D4, dur: 0.48 },

  { freq: NOTE.C4, dur: 2.2, harmony: NOTE.C5 },
  { freq: NOTE.REST, dur: 0.9 },
];

export class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private loopTimer: number | null = null;
  private isPlaying = false;
  private noteIndex = 0;
  private customAudio: HTMLAudioElement | null = null;
  private customTrackName: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.reverbNode = this.createHallReverb(this.ctx);
      const reverbGain = this.ctx.createGain();
      reverbGain.gain.value = 0.42;
      this.reverbNode.connect(reverbGain);
      reverbGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createHallReverb(ctx: AudioContext): ConvolverNode {
    const convolver = ctx.createConvolver();
    const duration = 2.8;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.7);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    convolver.buffer = impulse;
    return convolver;
  }

  private triggerCelestaTone(freq: number, startTime: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain || !this.reverbNode || freq <= 0) return;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, startTime);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(volume, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(volume * 0.32, startTime + Math.min(0.45, duration * 0.55));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(duration * 1.9, 1.4));

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.16, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.015, startTime + 0.65);

    const sparkGain = this.ctx.createGain();
    sparkGain.gain.setValueAtTime(0.06, startTime);
    sparkGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.32);

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    osc3.connect(sparkGain);
    sparkGain.connect(env);

    env.connect(this.masterGain);
    env.connect(this.reverbNode);

    const stopTime = startTime + Math.max(duration * 2.1, 1.55);
    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
  }

  private scheduleNextNote = () => {
    if (!this.isPlaying || !this.ctx || this.customAudio) return;

    const event = MELODY[this.noteIndex % MELODY.length];
    const now = this.ctx.currentTime + 0.03;

    if (event.freq > 0) {
      this.triggerCelestaTone(event.freq, now, event.dur, event.gain ?? 0.16);
      if (event.harmony) {
        this.triggerCelestaTone(event.harmony, now, event.dur * 1.25, 0.085);
      }
      if (event.dur >= 1.2) {
        this.triggerCelestaTone(event.freq * 2, now + 0.18, event.dur * 0.7, 0.045);
      }
    }

    this.noteIndex = (this.noteIndex + 1) % MELODY.length;
    this.loopTimer = window.setTimeout(this.scheduleNextNote, event.dur * 1000);
  };

  private stopSynthLoop() {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
  }

  public setCustomAudio(url: string, name: string) {
    this.stopSynthLoop();
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
    }
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0.72;
    this.customAudio = audio;
    this.customTrackName = name;
    this.isPlaying = true;
    void audio.play().catch(() => {
      // Autoplay fallback handled when user toggles play
    });
  }

  public clearCustomAudio() {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
      this.customAudio = null;
    }
    this.customTrackName = null;
    if (this.isPlaying) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.68, now + 0.5);
        this.scheduleNextNote();
      }
    }
  }

  public getCustomTrackName(): string | null {
    return this.customTrackName;
  }

  public start() {
    if (this.customAudio) {
      this.isPlaying = true;
      void this.customAudio.play().catch(() => {
        // Ignore gesture-blocked playback error
      });
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isPlaying) return;
    this.isPlaying = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.68, now + 0.6);
    this.scheduleNextNote();
  }

  public stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.customAudio) {
      this.customAudio.pause();
    }
    this.stopSynthLoop();
  }

  public playChimeCue(type: 'galaxy' | 'tree' | 'photo') {
    if (!this.isPlaying || this.customAudio) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.02;
    if (type === 'galaxy') {
      [NOTE.E5, NOTE.G5, NOTE.B5, NOTE.C6].forEach((f, idx) => {
        this.triggerCelestaTone(f, now + idx * 0.075, 0.85, 0.07);
      });
    } else if (type === 'tree') {
      [NOTE.C6, NOTE.G5, NOTE.E5, NOTE.C5].forEach((f, idx) => {
        this.triggerCelestaTone(f, now + idx * 0.065, 0.8, 0.065);
      });
    } else {
      this.triggerCelestaTone(NOTE.G5, now, 0.9, 0.075);
      this.triggerCelestaTone(NOTE.C6, now + 0.09, 1.1, 0.055);
    }
  }

  public dispose() {
    this.stop();
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
      this.customAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
