import test from "node:test";
import assert from "node:assert/strict";
import { buildAssistantContext, getLocalAssistantReply } from "../src/core/assistant.js";

test("assistant context exposes only bounded profile, game, rank and history fields", () => {
  const context = buildAssistantContext({
    profile: { name: "Player", bio: "private bio", email: "private@example.test" },
    games: [{ name: "Halo", platform: "xbox", progress: "In Arbeit", notes: "private notes" }],
    rank: { level: 4, title: "Veteran", prestige: 2, totalXp: 3400, progress: 40, xpToNextLevel: 600, secret: "hidden" },
    history: Array.from({ length: 7 }, (_, i) => ({ title: `Event ${i}`, occurredAt: "2026-12-30", private: true }))
  });
  assert.deepEqual(Object.keys(context.profile), ["name"]);
  assert.deepEqual(Object.keys(context.games[0]), ["name", "platform", "progress"]);
  assert.equal(context.rank.level, 4);
  assert.equal("secret" in context.rank, false);
  assert.equal(context.history.length, 5);
  assert.equal("private" in context.history[0], false);
});

test("assistant answers rank, game and history questions from supplied context", () => {
  const context = buildAssistantContext({
    profile: { name: "Arno" },
    games: [{ name: "Halo Infinite", platform: "xbox", progress: "In Arbeit" }],
    rank: { level: 12, title: "Veteran", prestige: 1, totalXp: 11100, xpToNextLevel: 500 },
    history: [{ title: "Spiel hinzugefügt", occurredAt: "2026-12-31T12:00:00.000Z" }]
  });
  assert.match(getLocalAssistantReply("Wie ist mein Rang?", context), /Level 12/);
  assert.match(getLocalAssistantReply("Zeig meine Spiele", context), /Halo Infinite/);
  assert.match(getLocalAssistantReply("Letzte Aktivitäten", context), /Spiel hinzugefügt/);
  assert.match(getLocalAssistantReply("Hallo", context), /Arno/);
});

test("assistant is transparent when a request needs the real AI service", () => {
  const context = buildAssistantContext({});
  assert.match(getLocalAssistantReply("Erzähl mir etwas über Elden Ring", context), /Backend-Verbindung/);
});

test("assistant safely handles malformed context and limits exposed data", () => {
  for (const input of [null, [], "bad", 42]) {
    const context = buildAssistantContext(input);
    assert.equal(context.profile.name, "Spieler");
    assert.equal(context.games.length, 0);
    assert.doesNotThrow(() => getLocalAssistantReply("Hallo", context));
  }
  const context = buildAssistantContext({
    profile: { name: { toString() { throw new Error("unsafe coercion"); } } },
    games: [null, [], { name: { toString() { throw new Error("unsafe coercion"); } }, platform: "xbox" }],
    history: [null, [], { title: "Valid", occurredAt: "2026-12-31T12:00:00.000Z" }],
    rank: { level: "70", totalXp: -1, progress: 120, prestige: 99 }
  });
  assert.equal(context.profile.name, "Spieler");
  assert.equal(context.games.length, 1);
  assert.equal(context.games[0].name, "Unbenanntes Spiel");
  assert.equal(context.history.length, 1);
  assert.equal(context.rank.level, 1);
  assert.equal(context.rank.totalXp, 0);
  assert.equal(context.rank.progress, 0);
  assert.equal(context.rank.prestige, 0);
});

test("assistant caps game context and rejects non-string messages", () => {
  const context = buildAssistantContext({ games: Array.from({ length: 600 }, (_, i) => ({ name: `Game ${i}` })) });
  assert.equal(context.games.length, 500);
  assert.match(getLocalAssistantReply({}, context), /Schreib mir kurz/);
});

test("assistant bounds history scanning before filtering malformed entries", () => {
  const history = Array.from({ length: 10000 }, () => null);
  history.push({ title: "Beyond input cap" });
  const context = buildAssistantContext({ history });
  assert.deepEqual(context.history, []);
});


test("assistant limits message matching to the first 1000 characters", () => {
  const context = buildAssistantContext({ rank: { level: 70, title: "Veteran", prestige: 1 } });
  const oversized = "x".repeat(1000) + " level";
  const reply = getLocalAssistantReply(oversized, context);
  assert.match(reply, /lokalen Vorschau-Modus/);
  assert.doesNotMatch(reply, /Dein aktueller Rang/);
});


test("assistant context selects the five newest valid history events and rejects impossible dates", () => {
  const history = [
    { title: "Alt", occurredAt: "2026-01-01T10:00:00.000Z" },
    { title: "Unmöglich", occurredAt: "2027-02-31T10:00:00.000Z" },
    { title: "Neu 3", occurredAt: "2026-12-29T10:00:00.000Z" },
    { title: "Neu 1", occurredAt: "2026-12-31T10:00:00.000Z" },
    { title: "Neu 2", occurredAt: "2026-12-30T10:00:00.000Z" },
    { title: "Neu 4", occurredAt: "2026-12-28T10:00:00.000Z" },
    { title: "Neu 5", occurredAt: "2026-12-27T10:00:00.000Z" },
    { title: "Neu 6", occurredAt: "2026-12-26T10:00:00.000Z" }
  ];
  const context = buildAssistantContext({ history });
  assert.deepEqual(context.history.map(event => event.title), ["Neu 1", "Neu 2", "Neu 3", "Neu 4", "Neu 5"]);
});
