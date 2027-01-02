import test from "node:test";
import assert from "node:assert/strict";
import { buildGamingStats, getGamePlaySessions } from "../src/core/stats.js";

test("gaming statistics reject impossible calendar dates consistently", () => {
  const invalidDate = "2027-02-31T12:00:00.000Z";
  const validDate = new Date().toISOString();
  const history = [
    { id: "invalid", type: "play-session", gameId: "g1", title: "Invalid", durationMinutes: 45, occurredAt: invalidDate },
    { id: "valid", type: "play-session", gameId: "g1", title: "Valid", durationMinutes: 30, occurredAt: validDate }
  ];

  assert.deepEqual(getGamePlaySessions(history, "g1").map(event => event.id), ["valid"]);
  const stats = buildGamingStats([{ id: "g1", name: "Game" }], history);
  assert.equal(stats.playSessions, 1);
  assert.equal(stats.sessionMinutes, 30);
  assert.equal(stats.topPlayedGames[0].sessions, 1);
  assert.equal(stats.topPlayedGames[0].minutes, 30);
});
