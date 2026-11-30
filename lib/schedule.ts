export type Level = 0 | 1 | 2;
export const levelNames = ["Busy", "If needed", "Free"] as const;
export type EventConfig = {
  name: string;
  startDate: string;
  endDate: string;
  startMinute: number;
  endMinute: number;
  duration: number;
};
export type Person = {
  id: string;
  name: string;
  slots: Level[];
  starred: boolean;
};
export type GroupEvent = {
  id: string;
  config: EventConfig;
  people: Person[];
  organizer: boolean;
  aiReady: boolean;
  mine: string | null;
};
export type Pick = {
  date: string;
  start: number;
  end: number;
  index: number;
  free: Person[];
  maybe: Person[];
  busy: Person[];
  mustFree: number;
};
export const zone = "America/New_York";

export function datesFor(config: EventConfig) {
  const days: string[] = [];
  for (
    let date = new Date(config.startDate + "T12:00:00Z");
    date.toISOString().slice(0, 10) <= config.endDate;
    date.setUTCDate(date.getUTCDate() + 1)
  )
    days.push(date.toISOString().slice(0, 10));
  return days;
}
export function timeLabel(minute: number) {
  const hour = Math.floor(minute / 60) % 24;
  return `${hour % 12 || 12}${minute % 60 ? ":30" : ""} ${hour >= 12 ? "PM" : "AM"}`;
}
export function dayLabel(date: string, long = false) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: long ? "long" : "short",
    month: long ? "short" : undefined,
    day: long ? "numeric" : undefined,
  });
}
export function slotCount(config: EventConfig) {
  return (
    (datesFor(config).length * (config.endMinute - config.startMinute)) / 30
  );
}
export function rankTimes(config: EventConfig, people: Person[]): Pick[] {
  if (!people.length) return [];
  const perDay = (config.endMinute - config.startMinute) / 30,
    length = config.duration / 30;
  const candidates: Pick[] = [];
  datesFor(config).forEach((date, day) => {
    for (let slot = 0; slot <= perDay - length; slot++) {
      const index = day * perDay + slot;
      // Availability must cover the entire meeting, including every half hour.
      const availability = people.map((person) => ({
        person,
        level: Math.min(...person.slots.slice(index, index + length)),
      }));
      if (
        availability.some(({ person, level }) => person.starred && level === 0)
      )
        continue;
      const free = availability
          .filter((a) => a.level === 2)
          .map((a) => a.person),
        maybe = availability.filter((a) => a.level === 1).map((a) => a.person);
      if (!free.length && !maybe.length) continue;
      candidates.push({
        date,
        start: config.startMinute + slot * 30,
        end: config.startMinute + (slot + length) * 30,
        index,
        free,
        maybe,
        busy: availability.filter((a) => a.level === 0).map((a) => a.person),
        mustFree: free.filter((p) => p.starred).length,
      });
    }
  });
  candidates.sort(
    (a, b) =>
      b.free.length - a.free.length ||
      a.maybe.length - b.maybe.length ||
      a.date.localeCompare(b.date) ||
      a.start - b.start,
  );
  return candidates.slice(0, 3);
}
export function pickReason(pick: Pick, people: Person[]) {
  const parts = [`${pick.free.length} of ${people.length} free`];
  if (pick.maybe.length)
    parts.push(
      `${pick.maybe.map((p) => p.name).join(", ")} ${pick.maybe.length === 1 ? "is" : "are"} 'if needed'`,
    );
  const must = people.filter((p) => p.starred).length;
  if (must)
    parts.push(
      pick.mustFree === must
        ? `${must === 2 ? "both" : "all"} must-haves free`
        : "all must-haves can attend",
    );
  return parts.join(", ") + ".";
}
// Resolve the offset on the actual event date, including daylight saving time.
export function easternInstant(date: string, minute: number) {
  const wall = Date.parse(`${date}T00:00:00Z`) + minute * 60_000;
  let instant = wall;
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const value = (name: string) =>
      Number(parts.find((p) => p.type === name)!.value);
    const asUTC = Date.UTC(
      value("year"),
      value("month") - 1,
      value("day"),
      value("hour"),
      value("minute"),
      value("second"),
    );
    const difference = wall - asUTC;
    if (!difference) return new Date(instant);
    instant += difference;
  }
  throw new Error(
    "This Eastern time does not exist because of daylight saving time. Choose another slot.",
  );
}
const compactUTC = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const icsEscape = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r/g, "");
export function calendarLinks(config: EventConfig, pick: Pick, url: string) {
  const start = easternInstant(pick.date, pick.start),
    end = easternInstant(pick.date, pick.end);
  const details = `Planned with Hoos Free?\nAll times in Eastern Time.\n${url}`;
  return {
    google:
      "https://calendar.google.com/calendar/render?" +
      new URLSearchParams({
        action: "TEMPLATE",
        text: config.name,
        dates: `${compactUTC(start)}/${compactUTC(end)}`,
        ctz: zone,
        details,
      }),
    outlook:
      "https://outlook.live.com/calendar/0/deeplink/compose?" +
      new URLSearchParams({
        path: "/calendar/action/compose",
        rru: "addevent",
        subject: config.name,
        startdt: start.toISOString(),
        enddt: end.toISOString(),
        body: details,
      }),
    start,
    end,
    details,
  };
}
export function calendarICS(
  config: EventConfig,
  pick: Pick,
  url: string,
  eventId: string,
) {
  const { start, end, details } = calendarLinks(config, pick, url);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hoos Free?//Scheduler//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-TIMEZONE:America/New_York",
    "BEGIN:VEVENT",
    `UID:${eventId}-${pick.date}-${pick.start}@hoosfree`,
    `DTSTAMP:${compactUTC(new Date())}`,
    `DTSTART:${compactUTC(start)}`,
    `DTEND:${compactUTC(end)}`,
    `SUMMARY:${icsEscape(config.name)}`,
    `DESCRIPTION:${icsEscape(details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return (
    lines
      .map((line) => {
        let folded = "",
          bytes = 0;
        for (const char of line) {
          const length = new TextEncoder().encode(char).length;
          if (bytes + length > 75) {
            folded += "\r\n ";
            bytes = 1;
          }
          folded += char;
          bytes += length;
        }
        return folded;
      })
      .join("\r\n") + "\r\n"
  );
}
