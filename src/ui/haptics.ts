// Vibration patterns for the cues, in milliseconds of vibration and pause. Only Chromium-based
// browsers have navigator.vibrate; everywhere else the setting is not offered.
import type { Cue } from '../core/feedback';

export const canVibrate = typeof navigator.vibrate === 'function';

const patterns: Partial<Record<Cue, number | number[]>> = {
  place: 12,
  correct: 12,
  wrong: [18, 60, 18],
  win: [40, 60, 40, 60, 160],
};

export function vibrate(cue: Cue) {
  const pattern = patterns[cue];
  if (!canVibrate || pattern === undefined) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers refuse without a recent tap; the cue is only a nicety.
  }
}
