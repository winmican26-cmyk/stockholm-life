import { GAME_TIME_ZONE } from "./clock";

const dayFormatters = new Map<string, Intl.DateTimeFormat>();

function dayFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = dayFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dayFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * Calendar day key (YYYY-MM-DD) for the given instant in the given time zone.
 * Used as the "game day" identifier for rosters and daily caps.
 */
export function gameDayKey(date: Date, timeZone: string = GAME_TIME_ZONE): string {
  const parts = dayFormatter(timeZone).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new Error(`Unable to format game day for time zone ${timeZone}`);
  }
  return `${year}-${month}-${day}`;
}
