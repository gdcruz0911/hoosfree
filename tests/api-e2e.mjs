import assert from "node:assert/strict";
const base = process.env.HOOS_TEST_URL || "http://localhost:5173";
const config = {
  name: "E2E verification",
  startDate: "2026-12-07",
  endDate: "2026-12-11",
  startMinute: 1020,
  endMinute: 1320,
};
async function request(path, body, headers = {}) {
  const response = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", Origin: base, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    data: response.headers.get("content-type")?.includes("application/json")
      ? await response.json()
      : { error: await response.text() },
  };
}
assert.equal(
  (await request("/api/events", { config: { ...config, name: " " } })).status,
  400,
);
assert.equal(
  (
    await request("/api/events", {
      config: { ...config, endDate: "2026-12-28" },
    })
  ).status,
  400,
);
const created = await request("/api/events", { config });
assert.equal(
  created.status,
  201,
  "Create an event using only start and end times.",
);
const path = `/api/events/${created.data.id}`;
const newEvent = (await request(path)).data;
assert.equal(newEvent.people.length, 0);
assert.equal(newEvent.config.duration, 300, "5–10 PM is a five-hour meeting.");
const editToken = crypto.randomUUID() + crypto.randomUUID();
const submission = { name: "Jordan", slots: Array(50).fill(2), editToken };
const saves = await Promise.all([
  request(path + "/responses", submission),
  request(path + "/responses", submission),
]);
assert(saves.every((r) => r.status === 200));
const publicView = (await request(path)).data;
assert.equal(publicView.people.length, 1);
assert.equal(publicView.organizer, false);
assert.equal(publicView.mine, null);
assert(!JSON.stringify(publicView).includes(editToken));
assert(!JSON.stringify(publicView).includes("editHash"));
assert(!JSON.stringify(publicView).includes(created.data.organizerToken));
const person = publicView.people[0];
assert.equal(
  (await request(path + `/responses/${person.id}/star`, { starred: true }))
    .status,
  403,
);
assert.equal(
  (
    await request(
      path + `/responses/${person.id}/star`,
      { starred: true },
      { "x-organizer-token": "wrong" },
    )
  ).status,
  403,
);
assert.equal(
  (
    await request(
      path + `/responses/${person.id}/star`,
      { starred: true },
      { "x-organizer-token": created.data.organizerToken },
    )
  ).status,
  200,
);
assert.equal(
  (await request(path, undefined, { "x-edit-token": editToken })).data.mine,
  person.id,
);
const updated = {
  ...submission,
  name: "Jordan updated",
  slots: Array(50).fill(1),
};
assert.equal((await request(path + "/responses", updated)).status, 200);
const refreshed = (await request(path)).data;
assert.equal(refreshed.people.length, 1);
assert.equal(refreshed.people[0].name, "Jordan updated");
assert.equal(refreshed.people[0].starred, true);
assert(refreshed.people[0].slots.every((s) => s === 1));
assert.equal(
  (await request(path + "/responses", { ...submission, name: "" })).status,
  400,
);
assert.equal(
  (await request(path + "/responses", { ...submission, slots: [2] })).status,
  400,
);
assert.equal((await request(path + "/parse", { text: "" })).status, 400);
if (!publicView.aiReady)
  assert.equal(
    (await request(path + "/parse", { text: "after 6" })).status,
    503,
  );
assert.equal((await request("/api/events/not-real")).status, 404);
assert.equal(
  (
    await request(path + "/responses", submission, {
      Origin: "https://untrusted.example",
    })
  ).status,
  403,
);
const clockChange = await request("/api/events", {
  config: {
    ...config,
    startDate: "2027-03-14",
    endDate: "2027-03-14",
    startMinute: 60,
    endMinute: 240,
  },
});
assert.equal(clockChange.status, 201);
const clockPath = `/api/events/${clockChange.data.id}/responses`;
const clockResponse = {
  name: "DST check",
  editToken: crypto.randomUUID() + crypto.randomUUID(),
};
assert.equal(
  (await request(clockPath, { ...clockResponse, slots: [0, 0, 2, 0, 0, 0] }))
    .status,
  400,
  "The public availability API must reject Free in the skipped 2 AM hour.",
);
assert.equal(
  (await request(clockPath, { ...clockResponse, slots: [2, 0, 0, 0, 2, 2] }))
    .status,
  200,
  "Valid availability around the clock change must remain saveable.",
);
console.log(
  "PASS: real HTTP + D1 create/join, concurrent duplicate saves, independent guest reads, edit ownership, organizer authorization, update persistence, invalid input, missing AI key, cross-origin rejection.",
);
