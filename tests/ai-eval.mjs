import assert from "node:assert/strict";
const base = process.env.HOOS_TEST_URL || "http://localhost:5173";
const config = {
  name: "AI interpretation evaluation",
  startDate: "2026-12-07",
  endDate: "2026-12-11",
  startMinute: 1020,
  endMinute: 1320,
  duration: 60,
};
async function post(path, data) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  assert(response.ok, result.error);
  return result;
}
const { id } = await post("/api/events", { config });
const cases = [
  {
    text: "Free after 6 except Tuesday, maybe Friday.",
    expected: (d, t) => (d === 1 || t < 2 ? 0 : d === 4 ? 1 : 2),
  },
  {
    text: "I could make it work Wednesday from 7 to 8 pm, otherwise busy.",
    expected: (d, t) => (d === 2 && t >= 4 && t < 6 ? 1 : 0),
  },
  {
    text: "Monday and Thursday 5:30-7 pm. Friday 8-10 pm. Not free other times.",
    expected: (d, t) =>
      ([0, 3].includes(d) && t >= 1 && t < 4) || (d === 4 && t >= 6) ? 2 : 0,
  },
  { text: "Busy Tuesday 6-7 pm.", expected: () => 0 },
  {
    text: "Free every day 6-9 pm except Wednesday. I can do Wednesday 7-8 if needed.",
    expected: (d, t) =>
      d === 2 ? (t >= 4 && t < 6 ? 1 : 0) : t >= 2 && t < 8 ? 2 : 0,
  },
  {
    text: "Free Thursday 6:15-7:45 pm.",
    expected: (d, t) => (d === 3 && t >= 3 && t < 5 ? 2 : 0),
  },
  {
    text: "Only free December 9 from 7 to 9 pm.",
    expected: (d, t) => (d === 2 && t >= 4 && t < 8 ? 2 : 0),
  },
];
for (const test of cases) {
  const result = await post(`/api/events/${id}/parse`, { text: test.text });
  const expected = Array.from({ length: 50 }, (_, i) =>
    test.expected(Math.floor(i / 10), i % 10),
  );
  assert.deepEqual(result.slots, expected, test.text);
  console.log("PASS:", test.text);
}
console.log("All live AI semantic evaluations passed.");
