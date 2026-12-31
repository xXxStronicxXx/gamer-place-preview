import test from "node:test";
import assert from "node:assert/strict";
import { filterHistoryEvents } from "../src/core/history.js";

process.env.TZ = "Europe/Berlin";

const event = (id, occurredAt) => ({
  id, title: id, type: "note", source: "manual", occurredAt, details: ""
});

test("date range includes the full 23-hour daylight-saving start day", () => {
  const events = [
    event("last-second", "2026-03-29T23:59:59+02:00"),
    event("next-day", "2026-03-30T00:00:00+02:00")
  ];
  const result = filterHistoryEvents(events, { from: "2026-03-29", to: "2026-03-29" });
  assert.deepEqual(result.map(item => item.id), ["last-second"]);
});

test("date range includes the full 25-hour daylight-saving end day", () => {
  const events = [
    event("late-evening", "2026-10-25T23:30:00+01:00"),
    event("next-day", "2026-10-26T00:00:00+01:00")
  ];
  const result = filterHistoryEvents(events, { from: "2026-10-25", to: "2026-10-25" });
  assert.deepEqual(result.map(item => item.id), ["late-evening"]);
});

test("invalid calendar dates do not accidentally exclude all history", () => {
  const events = [event("valid", "2026-05-10T12:00:00+02:00")];
  assert.deepEqual(filterHistoryEvents(events, { from: "2026-02-30" }).map(item => item.id), ["valid"]);
  assert.deepEqual(filterHistoryEvents(events, { to: "not-a-date" }).map(item => item.id), ["valid"]);
});
