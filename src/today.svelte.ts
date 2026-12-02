// The device's date while the page is open. Daily puzzles and streaks follow it, so it moves on at
// midnight. Timers wait while the page is hidden or the device sleeps, and the clock or the time zone
// may change meanwhile, so the date is read again whenever the page shows.
import { localDate, nextDayStart } from './core/calendar';

export const today = $state({ date: localDate(new Date()) });

let midnight: ReturnType<typeof setTimeout> | undefined;

function follow() {
  const now = new Date();
  today.date = localDate(now);
  clearTimeout(midnight);
  midnight = setTimeout(follow, nextDayStart(now).getTime() - now.getTime());
}

follow();
document.addEventListener('visibilitychange', follow);
