import { describe, expect, it } from "vitest";
import {
  addDays,
  formatFullDate,
  formatNearDay,
  formatTime,
  formatWhen,
  fromDayHour,
  startOfDay,
  startOfMonth,
  toDayHour,
} from "@/lib/jalali";

// 21 Dey 1405, 15:52 in Tehran.
const now = new Date("2027-01-11T12:22:00Z");

describe("Tehran days", () => {
  it("starts the day at midnight in Tehran, not at the server's midnight", () => {
    expect(startOfDay(now).toISOString()).toBe("2027-01-10T20:30:00.000Z");
    // Half past midnight in Tehran is still the evening before in UTC.
    expect(startOfDay(new Date("2027-01-10T21:00:00Z")).toISOString()).toBe("2027-01-10T20:30:00.000Z");
    expect(startOfDay(new Date("2027-01-10T20:00:00Z")).toISOString()).toBe("2027-01-09T20:30:00.000Z");
  });

  it("starts the month with the Jalali calendar", () => {
    // 1 Dey 1405 is 22 December 2026.
    expect(startOfMonth(now).toISOString()).toBe("2026-12-21T20:30:00.000Z");
    expect(startOfMonth(new Date("2026-12-21T20:29:00Z")).toISOString()).toBe("2026-11-21T20:30:00.000Z");
  });
});

describe("formatting", () => {
  it("writes the date and time in Persian", () => {
    expect(formatFullDate(now)).toBe("دوشنبه ۲۱ دی ۱۴۰۵");
    expect(formatTime(now)).toBe("۱۵:۵۲");
  });

  it("names the days around today", () => {
    expect(formatWhen(now, now)).toBe("امروز ۱۵:۵۲");
    expect(formatNearDay(addDays(now, -1), now)).toBe("دیروز");
    expect(formatNearDay(addDays(now, 1), now)).toBe("فردا");
    expect(formatNearDay(addDays(now, -2), now)).toBe("۱۹ دی");
  });
});

describe("day and hour", () => {
  const day = startOfDay(now);

  it("goes from a moment to the selects and back", () => {
    for (const hour of [1, 12, 23, 24]) {
      const at = fromDayHour(day, hour);
      expect(toDayHour(at)).toEqual({ day, hour });
    }
  });

  it("reads 23:59 as the end of the same day", () => {
    expect(toDayHour(new Date(fromDayHour(day, 24).getTime() - 60_000))).toEqual({ day, hour: 24 });
  });
});
