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


import { addHistoryEvent, updateHistoryEventTimestamp } from "../src/core/history.js";

test("history insertion sorts malformed stored timestamps without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const existing = [
    { id: "bad", occurredAt: hostile },
    { id: "older", occurredAt: "2026-12-30T09:00:00.000Z" }
  ];
  const result = addHistoryEvent(existing, {
    title: "New note", type: "note", occurredAt: "2026-12-31T10:00:00.000Z"
  }, "new");
  assert.equal(result.added, true);
  assert.deepEqual(result.events.map(event => event.id), ["new", "older", "bad"]);
  assert.equal(coerced, false);
});

test("history timestamp updates sort malformed stored timestamps without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const existing = [
    { id: "bad", occurredAt: hostile },
    { id: "target", occurredAt: "2026-12-30T09:00:00.000Z" },
    { id: "older", occurredAt: "2026-12-29T09:00:00.000Z" }
  ];
  const result = updateHistoryEventTimestamp(existing, "target", "2026-12-31T10:00:00.000Z");
  assert.equal(result.updated, true);
  assert.deepEqual(result.events.map(event => event.id), ["target", "older", "bad"]);
  assert.equal(coerced, false);
});


import { createHistoryEvent } from "../src/core/history.js";

test("history creation rejects padded event, game, and deduplication IDs", () => {
  const base = { title: "Halo session", type: "note", occurredAt: "2026-12-30T10:00:00.000Z" };
  for (const [input, id] of [
    [{ ...base }, " event-1 "],
    [{ ...base, gameId: " game-1 " }, "event-1"],
    [{ ...base, dedupeKey: " duplicate " }, "event-1"]
  ]) {
    assert.equal(createHistoryEvent(input, id).valid, false);
  }
  assert.equal(createHistoryEvent({ ...base, gameId: "game-1", dedupeKey: "duplicate" }, "event-1").valid, true);
});

test("history timestamp updates reject padded event IDs", () => {
  const events = [{ id: "event-1", occurredAt: "2026-12-30T10:00:00.000Z" }];
  const result = updateHistoryEventTimestamp(events, " event-1 ", "2026-12-31T10:00:00.000Z");
  assert.equal(result.updated, false);
  assert.equal(result.reason, "input");
});

test("history filters bound scans of malformed oversized event arrays", () => {
  const events = [...Array(10000).fill(null), {
    id: "beyond-limit", title: "Hidden", type: "note", source: "manual",
    occurredAt: "2026-12-30T10:00:00.000Z"
  }];
  assert.deepEqual(filterHistoryEvents(events), []);
  const withinLimit = [...Array(9999).fill(null), {
    id: "within-limit", title: "Visible", type: "note", source: "manual",
    occurredAt: "2026-12-30T10:00:00.000Z"
  }];
  assert.deepEqual(filterHistoryEvents(withinLimit).map(event => event.id), ["within-limit"]);
});


test("history timestamp updates reject oversized event arrays before scanning", () => {
  let scanned = false;
  const events = new Proxy(Array.from({ length: 10001 }, (_, index) => ({ id: `event-${index}` })), {
    get(target, property, receiver) {
      if (property === "findIndex" || property === "map" || property === "sort") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  const result = updateHistoryEventTimestamp(events, "event-0", "2026-12-31T10:00:00.000Z");
  assert.equal(result.updated, false);
  assert.equal(result.reason, "limit");
  assert.equal(result.events, events);
  assert.equal(scanned, false);
});

test("history timestamp updates reject overlong event IDs", () => {
  const events = [{ id: "event-1", occurredAt: "2026-12-30T10:00:00.000Z" }];
  const result = updateHistoryEventTimestamp(events, "e".repeat(181), "2026-12-31T10:00:00.000Z");
  assert.equal(result.updated, false);
  assert.equal(result.reason, "input");
});


test("history filters reject oversized queries before trimming or scanning", () => {
  let scanned = false;
  const events = new Proxy([{ id: "valid", title: "Halo", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00.000Z" }], {
    get(target, property, receiver) {
      if (property === "slice") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  assert.deepEqual(filterHistoryEvents(events, { query: "x".repeat(100000) }), []);
  assert.equal(scanned, false);
});

test("history filters ignore stored event fields outside supported raw bounds", () => {
  const valid = { id: "valid", title: "Halo", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00.000Z" };
  const events = [
    valid,
    { ...valid, id: "long-title", title: "T".repeat(161) },
    { ...valid, id: "long-details", details: "D".repeat(1001) },
    { ...valid, id: "long-date", occurredAt: "2".repeat(65) },
    { ...valid, id: "long-game", gameId: "g".repeat(121) },
    { ...valid, id: "long-id", id: "i".repeat(181) }
  ];
  assert.deepEqual(filterHistoryEvents(events).map(event => event.id), ["valid"]);
});
