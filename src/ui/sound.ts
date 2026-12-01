// Every sound is synthesised with Web Audio, so the game ships no audio files.
import type { Cue } from '../core/feedback';

/** One tone: a waveform gliding from one pitch to another (Hz), `start` and `length` in seconds. */
type Tone = { wave: OscillatorType; from: number; to?: number; start?: number; length: number; volume: number };

const sounds: Record<Cue, Tone[]> = {
  // Soft wooden knocks for drawing and taking pieces away.
  place: [{ wave: 'triangle', from: 540, to: 420, length: 0.07, volume: 0.22 }],
  remove: [{ wave: 'triangle', from: 360, to: 240, length: 0.07, volume: 0.18 }],
  // Short glides, down to go back and up to go forward.
  undo: [{ wave: 'sine', from: 520, to: 390, length: 0.08, volume: 0.16 }],
  redo: [{ wave: 'sine', from: 390, to: 520, length: 0.08, volume: 0.16 }],
  // A bright rising pair of high notes. Ears are most sensitive up there, so they play softer to
  // sound as loud as the rest.
  correct: [
    { wave: 'sine', from: 880, length: 0.09, volume: 0.12 },
    { wave: 'sine', from: 1320, start: 0.06, length: 0.16, volume: 0.12 },
  ],
  // A low, dull thud.
  wrong: [
    { wave: 'triangle', from: 196, to: 150, length: 0.18, volume: 0.26 },
    { wave: 'sine', from: 98, length: 0.2, volume: 0.2 },
  ],
  // A rising major arpeggio that rings out on its top note.
  win: [523, 659, 784, 1047].map((from, i) => ({ wave: 'triangle', from, start: i * 0.09, length: i === 3 ? 0.5 : 0.22, volume: 0.14 })),
};

/** Scales every volume above: the cues are a quiet backdrop to play, not the point of it. */
const LEVEL = 0.75;

let enabled = false;
let context: AudioContext | null = null;

/**
 * Turns sound on or off. While it is off the page never touches audio, so it cannot interrupt
 * the player's own music.
 */
export function setSound(on: boolean) {
  enabled = on;
}

export function playSound(cue: Cue) {
  if (!enabled) return;
  const audio = wake();
  if (!audio) return;
  const at = audio.currentTime + 0.01;
  for (const tone of sounds[cue]) play(audio, at, tone);
}

function wake(): AudioContext | null {
  if (!context) {
    try {
      // Safari: mix with the player's music instead of stopping it, and follow the ringer switch.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
      context = new AudioContext();
    } catch {
      return null;
    }
  }
  if (context.state !== 'running') context.resume().catch(() => {});
  return context;
}

// Browsers start audio only inside a tap or key press, and iOS suspends it while the page is in the
// background: every press wakes it, before the press itself plays anything.
for (const type of ['pointerdown', 'keydown', 'touchend'] as const) {
  addEventListener(type, () => enabled && wake(), { capture: true, passive: true });
}

function play(audio: AudioContext, at: number, { wave, from, to, start = 0, length, volume }: Tone) {
  const begin = at + start;
  const end = begin + length;
  const oscillator = new OscillatorNode(audio, { type: wave, frequency: from });
  if (to) {
    oscillator.frequency.setValueAtTime(from, begin);
    oscillator.frequency.exponentialRampToValueAtTime(to, end);
  }
  // A quick rise and a smooth fade, so no tone starts or stops with a click.
  const gain = new GainNode(audio, { gain: 0 });
  gain.gain.setValueAtTime(0, begin);
  gain.gain.linearRampToValueAtTime(volume * LEVEL, begin + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(begin);
  oscillator.stop(end + 0.02);
}
