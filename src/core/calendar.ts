// Calendar dates as `YYYY-MM-DD` text: how daily puzzles are named and solves are dated. Dates come
// from the device's own calendar, so players everywhere get the same puzzles on the same date.

/** `YYYY-MM-DD` naming a day that exists in the Gregorian calendar. */
export function isCalendarDate(value: string): boolean {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}

/** The date a moment falls on in the device's time zone. */
export function localDate(moment: Date): string {
  const pad = (n: number, width: number) => String(n).padStart(width, '0');
  return `${pad(moment.getFullYear(), 4)}-${pad(moment.getMonth() + 1, 2)}-${pad(moment.getDate(), 2)}`;
}

/**
 * Days from 1 January 1970 to a date. Days are counted on the calendar, not on the clock, so each
 * date is one day however many hours a clock change gives it.
 */
export function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** The moment the device's date next changes. Where the clocks skip midnight, the day starts when they land. */
export function nextDayStart(moment: Date): Date {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() + 1);
}
