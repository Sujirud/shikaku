/** Longest gap between ticks that still counts as play; a longer one means the device slept or the tab froze. */
export const MAX_TICK_GAP = 2000;

/**
 * Play time, summed from the gaps between ticks so that time when nothing ticked (a paused clock,
 * a sleeping device, a frozen tab) never counts. Times are in milliseconds.
 */
export type Clock = { elapsed: number; lastTick: number | null };

export const newClock = (): Clock => ({ elapsed: 0, lastTick: null });

export function tick(clock: Clock, now: number): Clock {
  if (clock.lastTick === null) return { ...clock, lastTick: now };
  const gap = now - clock.lastTick;
  return { elapsed: clock.elapsed + (gap <= MAX_TICK_GAP ? gap : 0), lastTick: now };
}

/** Stops counting: the next tick only restarts the count. */
export const pause = (clock: Clock): Clock => ({ ...clock, lastTick: null });
