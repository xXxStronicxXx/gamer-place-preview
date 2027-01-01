import test from "node:test";
import assert from "node:assert/strict";
import { addAchievement, addObjective, getAchievementProgress, getObjectiveProgress, isDuplicateGame, searchGames, sortGames } from "../src/core/library.js";

test("library duplicate checks ignore non-string values without coercion", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const games = [{ id: "1", name: "Halo", platform: "xbox" }, { id: "2", name: hostile, platform: "pc" }];
  assert.equal(isDuplicateGame(games, { name: "HALO", platform: "xbox" }), true);
  assert.equal(isDuplicateGame(games, { name: hostile, platform: "pc" }), false);
  assert.equal(isDuplicateGame(games, { name: "Halo", platform: hostile }), false);
});

test("duplicate game checks stop at the supported library boundary", () => {
  const games = Array.from({ length: 2001 }, (_, index) => ({ name: `Game ${index}`, platform: "xbox" }));
  games[2000] = { name: "Beyond limit", platform: "xbox" };
  assert.equal(isDuplicateGame(games, { name: "Beyond limit", platform: "xbox" }), false);
  assert.equal(isDuplicateGame(games, { name: "Game 1999", platform: "xbox" }), true);
});

test("library search only indexes explicit text values", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const games = [{ name: "Halo", platform: "xbox", notes: hostile, objectives: [{ text: hostile }], achievements: [{ name: hostile }] }];
  assert.deepEqual(searchGames(games, "halo"), games);
  assert.deepEqual(searchGames(games, hostile), games);
  assert.deepEqual(searchGames(games, "private"), []);
});

test("library search bounds games, objectives and achievements before scanning", () => {
  const games = Array.from({ length: 2001 }, (_, index) => ({ id: String(index), name: `Game ${index}` }));
  games[1999].objectives = Array.from({ length: 501 }, (_, index) => ({ text: index === 499 ? "inside-objective" : index === 500 ? "outside-objective" : "" }));
  games[1999].achievements = Array.from({ length: 1001 }, (_, index) => ({ name: index === 999 ? "inside-achievement" : index === 1000 ? "outside-achievement" : "" }));
  games[2000].name = "outside-game";
  assert.equal(searchGames(games, "inside-objective").length, 1);
  assert.equal(searchGames(games, "outside-objective").length, 0);
  assert.equal(searchGames(games, "inside-achievement").length, 1);
  assert.equal(searchGames(games, "outside-achievement").length, 0);
  assert.equal(searchGames(games, "outside-game").length, 0);
  assert.equal(searchGames(games).length, 2000);
});

test("library progress summaries respect objective and achievement limits", () => {
  const objectives = Array.from({ length: 501 }, (_, index) => ({ done: index < 500 }));
  const achievements = Array.from({ length: 1001 }, (_, index) => ({ unlocked: index < 1000, gamerscore: 10 }));
  assert.deepEqual(getObjectiveProgress(objectives), { total: 500, completed: 500, percent: 100 });
  const progress = getAchievementProgress(achievements);
  assert.equal(progress.total, 1000);
  assert.equal(progress.unlocked, 1000);
  assert.equal(progress.gamerscore, 10000);
  assert.equal(progress.unlockedGamerscore, 10000);
  assert.equal(progress.percent, 100);
});

test("objective and achievement duplicate checks do not coerce stored values", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  assert.equal(addObjective([{ text: hostile }], "Reach the tower").added, true);
  assert.equal(addAchievement([{ name: hostile }], "First win").added, true);
});

test("sorting ignores non-string names and non-string timestamps safely", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const games = [{ name: hostile, addedAt: hostile }, { name: "Alpha", addedAt: "2026-01-01T00:00:00Z" }];
  assert.doesNotThrow(() => sortGames(games, "name"));
  assert.doesNotThrow(() => sortGames(games, "recent"));
});


test("library sorting only processes the supported game limit", () => {
  const games = Array.from({ length: 2001 }, (_, index) => ({ id: String(index), name: `Game ${index}` }));
  games[2000].name = "Outside supported limit";
  const sorted = sortGames(games, "name");
  assert.equal(sorted.length, 2000);
  assert.equal(sorted.some(game => game.name === "Outside supported limit"), false);
});

test("new objective and achievement IDs are trimmed and bounded", () => {
  const objective = addObjective([], "Reach the tower", " objective-1 ");
  assert.equal(objective.objectives[0].id, "objective-1");
  const achievement = addAchievement([], "First win", 10, " achievement-1 ");
  assert.equal(achievement.achievements[0].id, "achievement-1");
  const oversized = "x".repeat(181);
  const fallbackObjective = addObjective([], "Find the key", oversized);
  const fallbackAchievement = addAchievement([], "Escape", 5, oversized);
  assert.notEqual(fallbackObjective.objectives[0].id, oversized);
  assert.notEqual(fallbackAchievement.achievements[0].id, oversized);
});

test("duplicate objective and achievement IDs remain within the 180-character limit", () => {
  const longId = "x".repeat(180);
  const objective = addObjective([{ id: longId, text: "Existing objective" }], "New objective", longId);
  const achievement = addAchievement([{ id: longId, name: "Existing achievement" }], "New achievement", 10, longId);
  assert.equal(objective.added, true);
  assert.equal(achievement.added, true);
  assert.ok(objective.objectives[1].id.length <= 180);
  assert.ok(achievement.achievements[1].id.length <= 180);
  assert.notEqual(objective.objectives[1].id, longId);
  assert.notEqual(achievement.achievements[1].id, longId);
});


test("library rejects oversized raw objective and achievement names", () => {
  assert.equal(addObjective([], " ".repeat(100000)).added, false);
  assert.equal(addObjective([], "x".repeat(121)).added, false);
  assert.equal(addAchievement([], "x".repeat(121)).added, false);
});

test("library sorting ignores oversized timestamps without parsing them", () => {
  const games = [
    { id: "bad", name: "Bad date", addedAt: "2".repeat(100000) },
    { id: "valid", name: "Valid date", addedAt: "2026-12-31T12:00:00.000Z" }
  ];
  assert.deepEqual(sortGames(games, "recent").map(game => game.id), ["valid", "bad"]);
});
