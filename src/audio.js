/* ==========================================================================
   Procedural Web Audio Instrumental Engine — "Nocturne for Eda"
   Soft Felt-Piano, Harp Harmonics & Lush Chamber Convolution Reverb
   Zero external audio assets required. Battery-conscious & tab-visibility safe.
   ========================================================================== */

class NocturneAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.isPlaying = false;
    this.userMuted = false;
    this.schedulerTimer = null;
    this.stepIndex = 0;
    this.nextNoteTime = 0;
    this.noiseBuffer = null;

    // Romantic Nocturne in Db Major / Bb Minor (~56 BPM, 8th-note grid = 0.535s)
    // Frequencies in Hz (warm felt-piano & delicate celesta register)
    this.N = {
      Db3: 138.59, F3: 174.61, Gb3: 185.00, Ab3: 207.65, Bb3: 233.08, C4: 261.63,
      Db4: 277.18, Eb4: 311.13, F4: 349.23, Gb4: 369.99, Ab4: 415.30, Bb4: 466.16,
      C5: 523.25, Db5: 554.37, Eb5: 622.25, F5: 698.46, Gb5: 739.99, Ab5: 830.61
    };

    // 32-step expressive nocturnal cycle (4 bars of 8 gentle pulses)
    this.score = [
      // Bar 1: Dbmaj7 (warm tender opening)
      { bass: 'Db3', notes: ['F4'], vel: 0.48, dur: 2.6 },
      { notes: ['Ab4'], vel: 0.34, dur: 1.8 },
      { notes: ['C5'], vel: 0.42, dur: 2.2 },
      { notes: ['Ab4'], vel: 0.28, dur: 1.5 },
      { notes: ['F5'], vel: 0.46, dur: 2.8 },
      { notes: ['Ab4'], vel: 0.26, dur: 1.4 },
      { notes: ['Eb5'], vel: 0.39, dur: 2.1 },
      { notes: ['Db5'], vel: 0.35, dur: 1.9 },

      // Bar 2: Bbm9 (intimate longing)
      { bass: 'Bb3', notes: ['F4'], vel: 0.45, dur: 2.6 },
      { notes: ['Ab4'], vel: 0.31, dur: 1.6 },
      { notes: ['C5'], vel: 0.41, dur: 2.2 },
      { notes: ['Db5'], vel: 0.44, dur: 2.4 },
      { notes: ['F5'], vel: 0.38, dur: 2.3 },
      { notes: ['C5'], vel: 0.27, dur: 1.5 },
      { notes: ['Ab4'], vel: 0.33, dur: 1.8 },
      { notes: ['F4'], vel: 0.25, dur: 1.5 },

      // Bar 3: Gbmaj7 (blossoming warmth)
      { bass: 'Gb3', notes: ['Db4'], vel: 0.46, dur: 2.7 },
      { notes: ['F4'], vel: 0.34, dur: 1.7 },
      { notes: ['Bb4'], vel: 0.43, dur: 2.3 },
      { notes: ['Ab4'], vel: 0.33, dur: 1.7 },
      { notes: ['Db5'], vel: 0.47, dur: 2.7 },
      { notes: ['Bb4'], vel: 0.28, dur: 1.5 },
      { notes: ['C5'], vel: 0.38, dur: 2.0 },
      { notes: ['Bb4'], vel: 0.31, dur: 1.7 },

      // Bar 4: Ab6sus4 -> Ab (gentle golden resolution)
      { bass: 'Ab3', notes: ['Eb4'], vel: 0.44, dur: 2.6 },
      { notes: ['Ab4'], vel: 0.33, dur: 1.7 },
      { notes: ['Db5'], vel: 0.42, dur: 2.1 },
      { notes: ['C5'], vel: 0.40, dur: 2.3 },
      { notes: ['Eb4', 'Ab4'], vel: 0.34, dur: 2.4 },
      { notes: ['F4'], vel: 0.28, dur: 1.6 },
      { notes: ['Ab4'], vel: 0.25, dur: 1.8 },
      { notes: [], vel: 0, dur: 1.0 }
    ];

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden && this.isPlaying) {
        this.ctx.suspend().catch(() => {});
      } else if (!document.hidden && this.isPlaying && !this.userMuted) {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    // Gentle master warmth filter
    const warmthFilter = this.ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
    warmthFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

    // Dry + Lush Chamber Convolution Reverb bus
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createReverbImpulse(2.9, 2.4);

    const dryGain = this.ctx.createGain();
    dryGain.gain.setValueAtTime(0.58, this.ctx.currentTime);

    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.52, this.ctx.currentTime);

    this.inputBus = this.ctx.createGain();
    this.inputBus.connect(dryGain);
    this.inputBus.connect(this.reverbNode);
    this.reverbNode.connect(wetGain);

    dryGain.connect(warmthFilter);
    wetGain.connect(warmthFilter);
    warmthFilter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Soft felt hammer noise transient buffer
    this.noiseBuffer = this._createFeltTransientBuffer();
  }

  _createReverbImpulse(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.018)));
        const white = Math.random() * 2 - 1;
        // One-pole lowpass on reverb tail for warm wooden chamber tone
        prev = prev * 0.72 + white * 0.28;
        data[i] = prev * env * 0.65;
      }
    }
    return impulse;
  }

  _createFeltTransientBuffer() {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 0.03);
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (len * 0.25));
      const w = Math.random() * 2 - 1;
      last = last * 0.82 + w * 0.18;
      data[i] = last * env;
    }
    return buf;
  }

  startOnGesture() {
    if (this.userMuted) return false;
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.isPlaying) {
      this.isPlaying = true;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.32, now + 2.2);
      this.nextNoteTime = now + 0.15;
      this._scheduleLoop();
    }
    return this.isPlaying;
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;

    if (this.isPlaying && !this.userMuted) {
      this.userMuted = true;
      this.isPlaying = false;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      if (this.schedulerTimer) {
        clearTimeout(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      return false;
    } else {
      this.userMuted = false;
      return this.startOnGesture();
    }
  }

  _scheduleLoop() {
    if (!this.isPlaying || !this.ctx) return;
    const lookAhead = 0.25;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const step = this.score[this.stepIndex % this.score.length];
      const humanJitter = (Math.random() - 0.5) * 0.024;
      const playTime = Math.max(this.ctx.currentTime + 0.01, this.nextNoteTime + humanJitter);

      if (step.bass) {
        this._playFeltNote(this.N[step.bass], playTime, 3.8, step.vel * 0.68, true);
      }
      if (step.notes) {
        step.notes.forEach((nName, idx) => {
          const freq = this.N[nName];
          if (freq) {
            this._playFeltNote(freq, playTime + idx * 0.045, step.dur, step.vel, false);
          }
        });
      }

      // Gentle rubato phrasing at bar boundaries
      const isBarEnd = (this.stepIndex % 8) === 7;
      this.nextNoteTime += isBarEnd ? 0.62 : 0.54;
      this.stepIndex++;
    }

    this.schedulerTimer = setTimeout(() => this._scheduleLoop(), 100);
  }

  _playFeltNote(freq, time, duration, velocity, isBass) {
    if (!this.ctx || !this.inputBus) return;

    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const peakCutoff = isBass ? freq * 3.2 : Math.min(1850, freq * 3.6 + 240);
    filter.frequency.setValueAtTime(peakCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.35), time + duration * 0.85);

    // Warm fundamental sine
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    // Soft detuned triangle body
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.0014, time);
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(isBass ? 0.22 : 0.16, time);

    // Gentle octave harmonic shimmer
    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, time);
    const osc3Gain = this.ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.038, time);
    osc3Gain.gain.exponentialRampToValueAtTime(0.001, time + duration * 0.45);

    // Envelope
    const peak = Math.max(0.01, velocity * 0.18);
    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(peak, time + (isBass ? 0.035 : 0.022));
    noteGain.gain.exponentialRampToValueAtTime(peak * 0.42, time + 0.35);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(filter);

    // Subtle felt hammer thump
    if (this.noiseBuffer && !isBass) {
      const hammer = this.ctx.createBufferSource();
      hammer.buffer = this.noiseBuffer;
      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(peak * 0.18, time);
      hammer.connect(hGain);
      hGain.connect(filter);
      hammer.start(time);
    }

    filter.connect(noteGain);
    noteGain.connect(this.inputBus);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);

    const stopAt = time + duration + 0.06;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  // Interactive harmonic chimes for Letters E, D, A, Golden Rose & Butterfly
  playInteractionChime(kind) {
    if (!this.ctx || !this.isPlaying || this.userMuted) return;
    const now = this.ctx.currentTime + 0.01;

    const chords = {
      envelope: [this.N.Db4, this.N.F4, this.N.Ab4, this.N.C5, this.N.F5],
      E: [this.N.Db4, this.N.F4, this.N.Ab4, this.N.Eb5],
      D: [this.N.Bb3, this.N.F4, this.N.C5, this.N.Db5],
      A: [this.N.Gb3, this.N.Db4, this.N.Bb4, this.N.F5],
      goldenRose: [this.N.Db4, this.N.Ab4, this.N.C5, this.N.F5, this.N.Ab5],
      butterfly: [this.N.Ab4, this.N.C5, this.N.Db5, this.N.F5, this.N.Ab5]
    };

    const notes = chords[kind] || chords.E;
    const spacing = kind === 'butterfly' ? 0.055 : 0.085;
    notes.forEach((freq, i) => {
      this._playFeltNote(freq, now + i * spacing, 2.4, 0.34, false);
    });
  }
}
