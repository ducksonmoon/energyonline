import { selectClass } from "@/components/admin/ui";
import { toFa } from "@/lib/format";
import { addDays, formatLongDay, formatNearDay, fromDayHour, startOfDay, toDayHour } from "@/lib/jalali";

/** How far ahead an end can be set. */
const DAYS = 60;

/** A moment in the coming weeks, in the Jalali calendar: one select for the day and one for the hour. */
export function DateHourSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Date | null;
  onChange: (value: Date) => void;
}) {
  const today = startOfDay();
  const chosen = value && toDayHour(value);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  // An end that has passed is still shown, so that it is clear why nothing is running.
  if (chosen && !days.some((d) => d.getTime() === chosen.day.getTime())) days.unshift(chosen.day);

  const name = (day: Date) => {
    const near = formatNearDay(day);
    return /^[۰-۹]/.test(near) ? formatLongDay(day) : `${near}، ${formatLongDay(day)}`;
  };

  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-2">
      <select
        aria-label={`روز ${label}`}
        value={chosen ? chosen.day.getTime() : ""}
        onChange={(e) => onChange(fromDayHour(new Date(Number(e.target.value)), chosen?.hour ?? 24))}
        className={`${selectClass} flex-[1.6]`}
      >
        {!chosen && (
          <option value="" disabled>
            انتخاب روز
          </option>
        )}
        {days.map((day) => (
          <option key={day.getTime()} value={day.getTime()}>
            {name(day)}
          </option>
        ))}
      </select>
      <select
        aria-label={`ساعت ${label}`}
        value={chosen?.hour ?? 24}
        disabled={!chosen}
        onChange={(e) => chosen && onChange(fromDayHour(chosen.day, Number(e.target.value)))}
        className={`${selectClass} flex-1`}
      >
        {Array.from({ length: 24 }, (_, i) => i + 1).map((hour) => (
          <option key={hour} value={hour}>
            {hour === 24 ? "آخر شب" : `ساعت ${toFa(hour)}`}
          </option>
        ))}
      </select>
    </div>
  );
}
