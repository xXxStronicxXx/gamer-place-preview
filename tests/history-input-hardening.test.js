import test from "node:test";
import assert from "node:assert/strict";
import { filterHistoryEvents } from "../src/core/history.js";

test("history filters ignore malformed filter values without coercion", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const events = [
    { id: "valid", title: "Halo session", type: "note", source: "manual", gameId: "game-1", occurredAt: "2026-12-30T10:00:00.000Z", details: "Campaign" },
    { id: "other", title: "Forza", type: "note", source: "manual", gameId: "game-2", occurredAt: "2026-12-30T11:00:00.000Z" }
  ];
  assert.deepEqual(filterHistoryEvents(events, { type: hostile }), events);
  assert.deepEqual(filterHistoryEvents(events, { gameId: hostile }), events);
  assert.deepEqual(filterHistoryEvents(events, { source: hostile }), events);
  assert.deepEqual(filterHistoryEvents(events, { query: hostile }), events);
});

test("history search reads only string title and details values", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const events = [
    { id: "valid", title: "Halo session", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00.000Z", details: hostile },
    { id: "malformed", title: hostile, type: "note", source: "manual", occurredAt: "2026-12-30T11:00:00.000Z", details: "Halo" }
  ];
  assert.deepEqual(filterHistoryEvents(events, { query: "halo" }).map(event => event.id), ["valid"]);
});
