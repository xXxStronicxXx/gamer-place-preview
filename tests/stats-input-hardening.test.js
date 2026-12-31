import test from "node:test";
import assert from "node:assert/strict";
import { buildGamingStats } from "../src/core/stats.js";

test("playtime aggregation ignores malformed game IDs and names without coercion", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const games = [
    { id: "valid", name: "Halo" },
    { id: hostile, name: "Malformed ID" },
    { id: "bad-name", name: hostile },
    { id: 7, name: "Numeric ID" }
  ];
  const history = [
    { type: "play-session", gameId: "valid", durationMinutes: 45, occurredAt: "2026-12-30T10:00:00.000Z" },
    { type: "play-session", gameId: "bad-name", durationMinutes: 30, occurredAt: "2026-12-30T11:00:00.000Z" },
    { type: "play-session", gameId: 7, durationMinutes: 60, occurredAt: "2026-12-30T12:00:00.000Z" }
  ];
  assert.doesNotThrow(() => buildGamingStats(games, history));
  const stats = buildGamingStats(games, history);
  assert.deepEqual(stats.topPlayedGames.map(game => ({ id: game.id, name: game.name, minutes: game.minutes })), [
    { id: "valid", name: "Halo", minutes: 45 },
    { id: "bad-name", name: "Unbekanntes Spiel", minutes: 30 }
  ]);
});


test("statistics ignore padded game IDs in libraries and session records", () => {
  const games = [
    { id: "game-1 ", name: "Padded game" },
    { id: "game-2", name: "Valid game" }
  ];
  const history = [
    { type: "play-session", gameId: "game-1 ", durationMinutes: 45, occurredAt: "2026-12-30T10:00:00.000Z" },
    { type: "play-session", gameId: "game-2 ", durationMinutes: 30, occurredAt: "2026-12-30T11:00:00.000Z" },
    { type: "play-session", gameId: "game-2", durationMinutes: 20, occurredAt: "2026-12-30T12:00:00.000Z" }
  ];
  const stats = buildGamingStats(games, history);
  assert.deepEqual(stats.topPlayedGames.map(game => ({ id: game.id, minutes: game.minutes })), [
    { id: "game-2", minutes: 20 }
  ]);
});
