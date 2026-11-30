import assert from "node:assert/strict";
import {
  calendarICS,
  calendarLinks,
  datesFor,
  easternInstant,
  rankTimes,
  pickReason,
  slotCount,
  timeLabel,
  type EventConfig,
  type Person,
} from "../lib/schedule";
import { configSchema, validateInterpretation } from "../lib/availability";
const config: EventConfig = {
  name: "Study group, finals week",
  startDate: "2026-12-07",
  endDate: "2026-12-11",
  startMinute: 1020,
  endMinute: 1320,
  duration: 60,
};
assert.equal(
  timeLabel(1440),
  "12 AM",
  "A window ending at midnight must not say noon.",
);
assert.equal(timeLabel(0), "12 AM");
assert.equal(timeLabel(720), "12 PM");
assert.equal(timeLabel(1410), "11:30 PM");
assert.equal(slotCount(config), 50);
assert.equal(datesFor(config).length, 5);
assert.equal(
  configSchema.safeParse({ ...config, startDate: "2026-02-30" }).success,
  false,
);
assert.equal(
  configSchema.safeParse({ ...config, endDate: "2026-12-24" }).success,
  false,
);
assert.equal(
  configSchema.safeParse({ ...config, duration: 330 }).success,
  false,
);
assert.equal(
  configSchema.safeParse({ ...config, endMinute: 1020 }).success,
  false,
);
const person = (id: string, starred: boolean, value: 0 | 1 | 2): Person => ({
  id,
  name: id,
  starred,
  slots: Array(50).fill(value),
});
const must = person("Maya", true, 2),
  jordan = person("Jordan", false, 2),
  sam = person("Sam", false, 2);
must.slots[0] = 0;
jordan.slots[3] = 1;
const picks = rankTimes(config, [must, jordan, sam]);
assert.equal(picks.length, 3);
assert(picks.every((p) => p.index !== 0));
assert.equal(picks[0].free.length, 3);
assert(picks.every((p) => !p.busy.some((person) => person.starred)));
const none = person("Alex", true, 0);
assert.deepEqual(rankTimes(config, [none]), []);
const maybe = person("Jordan", true, 1);
assert.equal(rankTimes(config, [maybe])[0].maybe.length, 1);
assert.match(
  pickReason(rankTimes(config, [maybe])[0], [maybe]),
  /Jordan is 'if needed'/,
);
// A half-hour free does not satisfy a one-hour meeting.
const partial = person("Partial", true, 0);
partial.slots[0] = 2;
assert.deepEqual(rankTimes(config, [partial]), []);
// Most Free wins, then fewest If needed, even when that means more Busy.
const short = {
  ...config,
  endDate: config.startDate,
  startMinute: 1020,
  endMinute: 1140,
  duration: 30,
};
const a: Person = { id: "a", name: "A", starred: false, slots: [2, 2, 2, 0] };
const b: Person = { id: "b", name: "B", starred: false, slots: [1, 0, 2, 0] };
assert.deepEqual(
  rankTimes(short, [a, b]).map((p) => p.start),
  [1080, 1050, 1020],
);
assert.equal(
  easternInstant("2026-12-07", 1140).toISOString(),
  "2026-12-08T00:00:00.000Z",
);
assert.equal(
  easternInstant("2027-07-05", 1140).toISOString(),
  "2027-07-05T23:00:00.000Z",
);
assert.throws(() => easternInstant("2027-03-14", 150));
// A suggested meeting must have unique Eastern endpoints and its stated duration.
for (const [date, startMinute, endMinute, slots] of [
  ["2027-03-14", 60, 120, [2, 2]],
  ["2027-03-14", 120, 180, [2, 2]],
  ["2027-11-07", 60, 120, [2, 2]],
  ["2027-11-07", 60, 90, [2]],
] as const) {
  const clockChange = {
    ...config,
    startDate: date,
    endDate: date,
    startMinute,
    endMinute,
    duration: endMinute - startMinute,
  };
  assert.deepEqual(
    rankTimes(clockChange, [
      { id: "a", name: "Alex", starred: true, slots: [...slots] },
    ]),
    [],
    `Do not suggest a skipped, repeated, or stretched Eastern window: ${date} ${startMinute}-${endMinute}`,
  );
}
const pick = rankTimes(config, [person("A", true, 2)])[0];
const links = calendarLinks(config, pick, "https://example.com/?event=123");
assert.equal(new URL(links.google).searchParams.get("ctz"), "America/New_York");
assert.equal(
  new URL(links.outlook).searchParams.get("startdt"),
  links.start.toISOString(),
);
const ics = calendarICS(
  { ...config, name: "Study; group, finals ".repeat(10) },
  pick,
  "https://example.com",
  "123",
);
assert(ics.includes("DTSTART:20261207T220000Z"));
assert(ics.includes("SUMMARY:Study\\; group\\, finals"));
assert(
  ics
    .split("\r\n")
    .every((line) => new TextEncoder().encode(line).length <= 75),
);
const raw = {
  summary: "After 6, no Tuesday, maybe Friday.",
  warnings: [],
  days: datesFor(config).map((date, d) => ({
    date,
    slots: Array.from({ length: 10 }, (_, t) =>
      d === 1 || t < 2 ? "busy" : d === 4 ? "if_needed" : "free",
    ),
  })),
};
const parsed = validateInterpretation(raw, config);
assert.deepEqual(parsed.slots.slice(0, 4), [0, 0, 2, 2]);
assert(parsed.slots.slice(10, 20).every((s) => s === 0));
assert(parsed.slots.slice(42).every((s) => s === 1));
const clockParsed = validateInterpretation(
  {
    summary: "Free all morning.",
    warnings: [],
    days: [
      {
        date: "2027-03-14",
        slots: ["free", "free", "free", "free", "free", "free"],
      },
    ],
  },
  {
    ...config,
    startDate: "2027-03-14",
    endDate: "2027-03-14",
    startMinute: 60,
    endMinute: 240,
  },
);
assert.deepEqual(
  clockParsed.slots,
  [2, 0, 0, 0, 2, 2],
  "AI output cannot make a skipped clock-change slot available.",
);
assert(clockParsed.warnings.some((warning) => /clock|daylight/i.test(warning)));
assert.throws(() =>
  validateInterpretation({ ...raw, days: raw.days.slice(1) }, config),
);
assert.throws(() =>
  validateInterpretation({ ...raw, days: [...raw.days].reverse() }, config),
);
assert.throws(() =>
  validateInterpretation(
    { ...raw, days: raw.days.map((day) => ({ ...day, slots: ["free"] })) },
    config,
  ),
);
console.log(
  "PASS: schedule ranking, full meeting coverage, must-haves, input boundaries, AI output validation, Eastern winter/summer/DST, calendar links, ICS escaping/folding.",
);
console.log(
  "AI semantic accuracy requires a live API key and is not verified by these fixture tests.",
);
