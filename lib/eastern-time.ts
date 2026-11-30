export const zone = "America/New_York";
const hour = 60 * 60 * 1000;
const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function wallValue(instant: number) {
  const parts = formatter.formatToParts(new Date(instant));
  const value = (name: string) =>
    Number(parts.find((part) => part.type === name)!.value);
  return Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );
}

function resolveEasternInstant(date: string, minute: number) {
  const wall = Date.parse(`${date}T00:00:00Z`) + minute * 60_000;
  let instant = wall;
  for (let i = 0; i < 3; i++) {
    const difference = wall - wallValue(instant);
    if (!difference) {
      // The fixed grid cannot distinguish the two occurrences of a repeated hour.
      if (
        wallValue(instant - hour) === wall ||
        wallValue(instant + hour) === wall
      )
        return null;
      return new Date(instant);
    }
    instant += difference;
  }
  return null;
}

export function easternInstant(date: string, minute: number) {
  const instant = resolveEasternInstant(date, minute);
  if (!instant)
    throw new Error(
      "This Eastern time is skipped or repeated because of daylight saving time. Choose another slot.",
    );
  return instant;
}

export function easternWindow(
  date: string,
  startMinute: number,
  endMinute: number,
) {
  const start = resolveEasternInstant(date, startMinute);
  const end = resolveEasternInstant(date, endMinute);
  if (
    !start ||
    !end ||
    end.getTime() - start.getTime() !== (endMinute - startMinute) * 60_000
  )
    return null;
  return { start, end };
}
