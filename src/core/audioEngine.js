/**
 * 8-bit Chiptune Web Audio API Synthesizer for Red Starfall.
 * Inputs: EVENT_IDS.PLAY_SFX, EVENT_IDS.PLAY_MUSIC, EVENT_IDS.STOP_MUSIC, volume/mute controls.
 * Outputs: Synthesized pulse/triangle/noise audio via Web Audio API.
 * Dependencies: ids.js, eventBus.js.
 */
import { EVENT_IDS, MUSIC_IDS, SFX_IDS } from '../data/ids.js';

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50,
};

const TRACKS = {
  [MUSIC_IDS.TITLE]: {
    tempoMs: 220,
    lead: ['E4', 'G4', 'B4', 'E5', 'D5', 'B4', 'G4', 'A4', 'B4', null, 'E4', 'G4', 'A4', 'C5', 'B4', 'A4'],
    bass: ['E3', 'E3', 'G3', 'G3', 'D3', 'D3', 'G3', 'G3', 'E3', 'E3', 'E3', 'E3', 'A3', 'A3', 'B3', 'B3'],
  },
  [MUSIC_IDS.OVERWORLD]: {
    tempoMs: 210,
    lead: ['C5', 'E5', 'G5', 'E5', 'F5', 'D5', 'B4', 'G4', 'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', null],
    bass: ['C3', 'G3', 'C3', 'G3', 'F3', 'D3', 'G3', 'D3', 'C3', 'G3', 'E3', 'C3', 'G3', 'D3', 'G3', 'G3'],
  },
  [MUSIC_IDS.DUNGEON]: {
    tempoMs: 260,
    lead: ['A4', null, 'C5', 'B4', 'A4', null, 'E4', null, 'F4', 'E4', 'D4', null, 'E4', 'G4', 'Fs4', null],
    bass: ['A3', 'A3', 'E3', 'E3', 'A3', 'A3', 'E3', 'E3', 'D3', 'D3', 'D3', 'D3', 'E3', 'E3', 'E3', 'E3'],
  },
  [MUSIC_IDS.BATTLE]: {
    tempoMs: 145,
    lead: ['E5', 'E5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'B4', 'C5', 'D5'],
    bass: ['E3', 'B3', 'E3', 'B3', 'D3', 'A3', 'D3', 'A3', 'C3', 'G3', 'C3', 'G3', 'B3', 'F3', 'E3', 'B3'],
  },
  [MUSIC_IDS.BOSS]: {
    tempoMs: 130,
    lead: ['E5', 'Eb5', 'E5', 'B4', 'G5', 'Fs5', 'G5', 'E5', 'A5', 'G5', 'Fs5', 'E5', 'Eb5', 'E5', 'B4', null],
    bass: ['E3', 'E3', 'Eb3', 'Eb3', 'E3', 'E3', 'G3', 'G3', 'A3', 'A3', 'Fs4', 'E3', 'Eb3', 'B3', 'E3', 'B3'],
  },
  [MUSIC_IDS.VICTORY]: {
    tempoMs: 180,
    lead: ['C5', 'E5', 'G5', 'C6', null, 'G5', 'C6', null],
    bass: ['C3', 'G3', 'E3', 'C3', 'G3', 'E3', 'C3', 'C3'],
  },
  [MUSIC_IDS.GAME_OVER]: {
    tempoMs: 320,
    lead: ['E4', 'Eb4', 'D4', 'C4', null, null],
    bass: ['A3', 'Ab3', 'G3', 'C3', null, null],
  },
};

export class AudioEngine {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.35;
    this.muted = false;
    try {
      const prefs = JSON.parse(localStorage.getItem('redstarfall_audio_prefs_v1') || 'null');
      if (prefs && typeof prefs === 'object') {
        if (typeof prefs.volume === 'number') this.volume = Math.max(0, Math.min(1, prefs.volume));
        if (typeof prefs.muted === 'boolean') this.muted = prefs.muted;
      }
    } catch {
      // Ignore corrupted audio prefs
    }
    this.currentMusic = MUSIC_IDS.NONE;
    this._musicTimer = null;
    this._stepIndex = 0;

    this.eventBus.on(EVENT_IDS.PLAY_SFX, ({ sfxId }) => this.playSfx(sfxId));
    this.eventBus.on(EVENT_IDS.PLAY_MUSIC, ({ musicId }) => this.playMusic(musicId));
    this.eventBus.on(EVENT_IDS.STOP_MUSIC, () => this.stopMusic());
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this._syncGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    this._savePrefs();
    this._syncGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._savePrefs();
    this._syncGain();
  }

  _savePrefs() {
    try {
      localStorage.setItem(
        'redstarfall_audio_prefs_v1',
        JSON.stringify({ volume: this.volume, muted: this.muted })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _syncGain() {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
  }

  _tone(freq, duration, type = 'square', gainAmt = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(gainAmt, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _noise(duration, gainAmt = 0.15, delay = 0) {
    if (!this.ctx || this.muted) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainAmt, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  playMusic(musicId) {
    if (musicId === this.currentMusic) return;
    this.stopMusic();
    this.currentMusic = musicId;
    const track = TRACKS[musicId];
    if (!track) return;

    this._stepIndex = 0;
    const tick = () => {
      if (this.currentMusic !== musicId) return;
      if (this.ctx && this.ctx.state === 'running' && !this.muted) {
        const idx = this._stepIndex % track.lead.length;
        const leadNote = track.lead[idx];
        const bassNote = track.bass[idx];
        const dur = (track.tempoMs / 1000) * 0.85;
        if (leadNote && NOTE_FREQ[leadNote]) {
          this._tone(NOTE_FREQ[leadNote], dur, 'square', 0.12);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this._tone(NOTE_FREQ[bassNote], dur, 'triangle', 0.16);
        }
        this._stepIndex++;
      }
    };
    tick();
    this._musicTimer = setInterval(tick, track.tempoMs);
  }

  stopMusic() {
    this.currentMusic = MUSIC_IDS.NONE;
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  playSfx(sfxId) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    switch (sfxId) {
      case SFX_IDS.CURSOR:
        this._tone(660, 0.045, 'square', 0.14);
        break;
      case SFX_IDS.CONFIRM:
        this._tone(523, 0.06, 'square', 0.16, 0);
        this._tone(784, 0.08, 'square', 0.16, 0.055);
        break;
      case SFX_IDS.CANCEL:
        this._tone(392, 0.06, 'square', 0.14, 0);
        this._tone(262, 0.08, 'square', 0.14, 0.055);
        break;
      case SFX_IDS.STEP:
        this._noise(0.03, 0.05);
        break;
      case SFX_IDS.BUMP:
        this._tone(110, 0.08, 'triangle', 0.2, 0, 70);
        break;
      case SFX_IDS.DOOR:
        this._tone(220, 0.08, 'square', 0.16, 0);
        this._tone(330, 0.12, 'square', 0.16, 0.07);
        break;
      case SFX_IDS.CHEST:
        this._tone(523, 0.08, 'square', 0.18, 0);
        this._tone(659, 0.08, 'square', 0.18, 0.08);
        this._tone(784, 0.08, 'square', 0.18, 0.16);
        this._tone(1046, 0.22, 'square', 0.2, 0.24);
        break;
      case SFX_IDS.PUZZLE:
        this._tone(440, 0.09, 'square', 0.18, 0);
        this._tone(554, 0.09, 'square', 0.18, 0.09);
        this._tone(659, 0.09, 'square', 0.18, 0.18);
        this._tone(880, 0.22, 'square', 0.2, 0.27);
        break;
      case SFX_IDS.HIT:
        this._noise(0.09, 0.25);
        this._tone(180, 0.09, 'sawtooth', 0.18, 0, 75);
        break;
      case SFX_IDS.CRIT:
        this._noise(0.14, 0.32);
        this._tone(320, 0.12, 'square', 0.22, 0, 90);
        this._tone(640, 0.1, 'square', 0.18, 0.05);
        break;
      case SFX_IDS.MAGIC:
        this._tone(520, 0.18, 'square', 0.16, 0, 980);
        this._tone(780, 0.18, 'triangle', 0.16, 0.08, 420);
        break;
      case SFX_IDS.HEAL:
        this._tone(523, 0.09, 'triangle', 0.2, 0);
        this._tone(659, 0.09, 'triangle', 0.2, 0.08);
        this._tone(784, 0.16, 'triangle', 0.22, 0.16);
        break;
      case SFX_IDS.MISS:
        this._tone(280, 0.08, 'triangle', 0.12, 0, 160);
        break;
      case SFX_IDS.LEVEL_UP:
        this._tone(440, 0.08, 'square', 0.18, 0);
        this._tone(554, 0.08, 'square', 0.18, 0.08);
        this._tone(659, 0.08, 'square', 0.18, 0.16);
        this._tone(880, 0.28, 'square', 0.22, 0.24);
        break;
      case SFX_IDS.SAVE:
        this._tone(659, 0.08, 'square', 0.16, 0);
        this._tone(880, 0.18, 'square', 0.18, 0.08);
        break;
      case SFX_IDS.STAR_CHIME:
        this._tone(988, 0.12, 'square', 0.18, 0);
        this._tone(1046, 0.35, 'square', 0.2, 0.11);
        break;
      default:
        break;
    }
  }
}
