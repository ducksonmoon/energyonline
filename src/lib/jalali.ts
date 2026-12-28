/**
 * Dates as the shop's staff read them: the Jalali calendar and Tehran's clock,
 * whatever the server's own time zone is. Iran has had no daylight saving time
 * since 2022, so the distance to UTC is fixed.
 */
const TEHRAN = "Asia/Tehran";
const OFFSET = 3.5 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: TEHRAN, ...options });
const weekdayFormat = formatter({ weekday: "long" });
const dayFormat = formatter({ day: "numeric", month: "long" });
const yearFormat = formatter({ year: "numeric" });
const timeFormat = formatter({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayNumber = new Intl.DateTimeFormat("en-US-u-ca-persian", { timeZone: TEHRAN, day: "numeric" });

export function startOfDay(at = new Date()): Date {
  return new Date(Math.floor((at.getTime() + OFFSET) / DAY) * DAY - OFFSET);
}

export function addDays(day: Date, count: number): Date {
  return new Date(day.getTime() + count * DAY);
}

export function startOfMonth(at = new Date()): Date {
  return addDays(startOfDay(at), 1 - parseInt(dayNumber.format(at), 10));
}

/** "دوشنبه" */
export const formatWeekday = (at: Date) => weekdayFormat.format(at);
/** "۲۱ دی" */
export const formatDay = (at: Date) => dayFormat.format(at);
/** "دوشنبه ۲۱ دی" */
export const formatLongDay = (at: Date) => `${formatWeekday(at)} ${formatDay(at)}`;
/** "دوشنبه ۲۱ دی ۱۴۰۵" */
export const formatFullDate = (at: Date) => `${formatLongDay(at)} ${yearFormat.format(at)}`;
/** "۱۵:۵۲" */
export const formatTime = (at: Date) => timeFormat.format(at);

/** "امروز"، "فردا"، "دیروز" or the day itself. */
export function formatNearDay(at: Date, now = new Date()): string {
  const distance = Math.round((startOfDay(at).getTime() - startOfDay(now).getTime()) / DAY);
  return { [-1]: "دیروز", 0: "امروز", 1: "فردا" }[distance] ?? formatDay(at);
}

/** "امروز ۱۵:۵۲" */
export function formatWhen(at: Date, now = new Date()): string {
  return `${formatNearDay(at, now)} ${formatTime(at)}`;
}

/**
 * A moment as a day and a whole hour from 1 to 24, for two selects. Midnight
 * belongs to the day it ends, which is how people say "تا آخر شب پنج‌شنبه".
 */
export function toDayHour(at: Date): { day: Date; hour: number } {
  const rounded = new Date(Math.round(at.getTime() / HOUR - 0.5) * HOUR + HOUR / 2);
  const day = startOfDay(new Date(rounded.getTime() - 1));
  return { day, hour: Math.round((rounded.getTime() - day.getTime()) / HOUR) };
}

export function fromDayHour(day: Date, hour: number): Date {
  return new Date(day.getTime() + hour * HOUR);
}
