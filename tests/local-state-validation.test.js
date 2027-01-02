import test from "node:test";
import assert from "node:assert/strict";
import { normalizeStoredFeedback, normalizeStoredSettings, MAX_FEEDBACK_ITEMS } from "../src/core/local-state.js";

test("stored settings accept only known themes and boolean preferences", () => {
  assert.deepEqual(normalizeStoredSettings(null), {
    theme: "graphite", reducedMotion: false, sounds: false, privateProfile: true
  });
  assert.deepEqual(normalizeStoredSettings({
    theme: "moss", reducedMotion: true, sounds: "yes", privateProfile: false,
    injected: "ignored"
  }), {
    theme: "moss", reducedMotion: true, sounds: false, privateProfile: false
  });
  assert.deepEqual(normalizeStoredSettings(["moss"]), {
    theme: "graphite", reducedMotion: false, sounds: false, privateProfile: true
  });
});

test("stored feedback drops malformed, duplicate and oversized records", () => {
  const valid = {
    id: "feedback-1", type: "bug", title: "Anzeige", description: "Fehlerbeschreibung",
    appVersion: "0.99.16", device: "Browser", createdAt: "2027-01-01T10:00:00.000Z",
    status: "Lokal gespeichert"
  };
  const result = normalizeStoredFeedback([
    null, [], { ...valid, id: "feedback-1" }, valid,
    { ...valid, id: "feedback-2", title: "T".repeat(121) },
    { ...valid, id: "feedback-3", createdAt: "x".repeat(65) },
    { ...valid, id: "feedback-4", createdAt: "not-a-date" },
    { ...valid, id: "feedback-5", type: "unexpected" }
  ]);
  assert.equal(result.length, 2);
  assert.deepEqual(result.map(item => item.id), ["feedback-1", "feedback-5"]);
  assert.equal(result[1].type, "other");
});

test("stored feedback inspects only the latest bounded window", () => {
  const records = Array.from({ length: MAX_FEEDBACK_ITEMS + 1 }, (_, index) => ({
    id: "feedback-" + index,
    title: "Report " + index,
    description: "Description",
    createdAt: "2027-01-01T10:00:00.000Z"
  }));
  const result = normalizeStoredFeedback(records);
  assert.equal(result.length, MAX_FEEDBACK_ITEMS);
  assert.equal(result[0].id, "feedback-1");
  assert.equal(result.at(-1).id, "feedback-1000");
});

test("stored feedback ignores oversized raw text before trimming", () => {
  const result = normalizeStoredFeedback([{
    id: "feedback-long",
    title: " ".repeat(100000),
    description: "Description",
    createdAt: "2027-01-01T10:00:00.000Z"
  }]);
  assert.deepEqual(result, []);
});
