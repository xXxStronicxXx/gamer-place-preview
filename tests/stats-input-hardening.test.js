import test from "node:test";
import assert from "node:assert/strict";
import { buildGamingStats, getGamePlaySessions } from "../src/core/stats.js";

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

test("statistics bound game, history, objective and achievement scans", () => {
  const games = Array.from({ length: 2001 }, (_, index) => ({
    id: `game-${index}`, name: `Game ${index}`,
    ...(index === 0 ? {
      objectives: Array.from({ length: 501 }, (_, objective) => ({ done: objective === 0 })),
      achievements: Array.from({ length: 1001 }, (_, achievement) => ({ gamerscore: 5, unlocked: achievement === 0 }))
    } : {})
  }));
  const history = Array.from({ length: 10001 }, (_, index) => ({
    id: `event-${index}`, type: "play-session", gameId: "game-0",
    durationMinutes: 1, occurredAt: "2026-12-30T10:00:00.000Z"
  }));
  const stats = buildGamingStats(games, history);
  assert.equal(stats.totalGames, 2000);
  assert.equal(stats.totalObjectives, 500);
  assert.equal(stats.totalAchievements, 1000);
  assert.equal(stats.playSessions, 10000);
  assert.equal(stats.sessionMinutes, 10000);
});


test("statistics ignore oversized session timestamps and game IDs", () => {
  const games = [{ id: "game-1", name: "Halo" }];
  const history = [
    { type: "play-session", gameId: "game-1", durationMinutes: 45, occurredAt: "2".repeat(100000), title: "Long date" },
    { type: "play-session", gameId: "g".repeat(121), durationMinutes: 45, occurredAt: "2026-12-30T10:00:00.000Z", title: "Long game ID" },
    { type: "play-session", gameId: "game-1", durationMinutes: 30, occurredAt: "2026-12-30T11:00:00.000Z", title: "Valid" }
  ];
  const stats = buildGamingStats(games, history);
  assert.equal(stats.playSessions, 1);
  assert.equal(stats.sessionMinutes, 30);
  assert.equal(stats.topPlayedGames[0].minutes, 30);
});

test("game session detail view ignores oversized raw text fields", () => {
  const events = [
    { id: "long-title", type: "play-session", gameId: "game-1", title: "T".repeat(161), durationMinutes: 20, occurredAt: "2026-12-30T10:00:00.000Z" },
    { id: "long-details", type: "play-session", gameId: "game-1", title: "Valid", details: "D".repeat(1001), durationMinutes: 20, occurredAt: "2026-12-30T11:00:00.000Z" },
    { id: "valid", type: "play-session", gameId: "game-1", title: "Valid", details: "Campaign", durationMinutes: 20, occurredAt: "2026-12-30T12:00:00.000Z" }
  ];
  assert.deepEqual(getGamePlaySessions(events, "game-1").map(event => event.id), ["valid"]);
});


test("statistics ignore oversized game IDs and names before normalization", () => {
  const games = [
    { id: "g".repeat(121), name: "Oversized ID" },
    { id: "game-1", name: "N".repeat(100000) }
  ];
  const history = [
    { type: "play-session", gameId: "g".repeat(121), durationMinutes: 45, occurredAt: "2026-12-30T10:00:00.000Z" },
    { type: "play-session", gameId: "game-1", durationMinutes: 30, occurredAt: "2026-12-30T11:00:00.000Z" }
  ];
  const stats = buildGamingStats(games, history);
  assert.equal(stats.topPlayedGames.length, 1);
  assert.equal(stats.topPlayedGames[0].name, "Unbekanntes Spiel");
  assert.equal(stats.topPlayedGames[0].minutes, 30);
});
