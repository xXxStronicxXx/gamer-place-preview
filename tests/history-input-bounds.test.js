import test from "node:test";
import assert from "node:assert/strict";
import { createHistoryEvent, updateHistoryEventTimestamp } from "../src/core/history.js";

const base = {
  title: "A note",
  type: "note",
  occurredAt: "2026-12-31T12:00:00.000Z"
};

test("history event rejects oversized raw title and ID before trimming", () => {
  assert.equal(createHistoryEvent({ ...base, title: "x".repeat(161) }, "event-1").reason, "title");
  assert.equal(createHistoryEvent(base, "x".repeat(181)).reason, "id");
});

test("history event rejects oversized date, game ID and dedupe key before parsing or trimming", () => {
  assert.equal(createHistoryEvent({ ...base, occurredAt: "2".repeat(65) }, "event-1").reason, "date");
  assert.equal(createHistoryEvent({ ...base, gameId: "g".repeat(121) }, "event-1").reason, "game-id");
  assert.equal(createHistoryEvent({ ...base, dedupeKey: "d".repeat(181) }, "event-1").reason, "dedupe-key");
});

test("history event rejects oversized details before trimming", () => {
  assert.equal(createHistoryEvent({ ...base, details: " ".repeat(1001) }, "event-1").reason, "details");
});

test("history event accepts values at the supported raw input limits", () => {
  const result = createHistoryEvent({
    ...base,
    title: "T".repeat(160),
    details: "D".repeat(1000),
    gameId: "g".repeat(120),
    dedupeKey: "d".repeat(180)
  }, "i".repeat(180));
  assert.equal(result.valid, true);
  assert.equal(result.value.title.length, 160);
  assert.equal(result.value.details.length, 1000);
});


test("history timestamp updates reject oversized raw timestamps before parsing", () => {
  const events = [{ id: "event-1", occurredAt: "2026-12-30T10:00:00.000Z" }];
  const result = updateHistoryEventTimestamp(events, "event-1", "2".repeat(100000));
  assert.equal(result.updated, false);
  assert.equal(result.reason, "date");
  assert.equal(result.events, events);
});
