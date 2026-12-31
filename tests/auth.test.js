import test from "node:test";
import assert from "node:assert/strict";
import { validateAuthInput, getAuthErrorMessage, registerAccount, signInAccount, updateAccountPassword } from "../src/core/auth.js";

test("normalizes valid email addresses", () => {
  assert.deepEqual(validateAuthInput({ email: "  PLAYER@Example.com ", password: "securepass" }), {
    valid: true,
    email: "player@example.com"
  });
});

test("rejects malformed email addresses", () => {
  assert.equal(validateAuthInput({ email: "not-an-email" }).valid, false);
});

test("requires a minimum password length", () => {
  assert.equal(validateAuthInput({ email: "player@example.com", password: "short" }).valid, false);
});

test("checks password confirmation", () => {
  assert.equal(validateAuthInput({ email: "player@example.com", password: "securepass", confirmPassword: "different" }).message, "Die Passwörter stimmen nicht überein.");
});

test("maps common authentication errors to German messages", () => {
  assert.equal(getAuthErrorMessage({ code: "invalid_credentials" }), "E-Mail-Adresse oder Passwort ist nicht korrekt.");
  assert.match(getAuthErrorMessage({ code: "email_not_confirmed" }), /E-Mail-Adresse/);
});

import { searchAuthenticatedGameCatalog } from "../src/core/auth.js";

test("authenticated catalog search requires a valid session and calls the protected function", async () => {
  let invoked = null;
  const client = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test-token" } }, error: null }) },
    functions: { invoke: async (name, options) => {
      invoked = { name, body: options.body };
      return { data: { games: [{ id: 21, name: "Example" }] }, error: null };
    } }
  };
  const result = await searchAuthenticatedGameCatalog(" Example ", client);
  assert.deepEqual(invoked, { name: "game-catalog", body: { query: "Example" } });
  assert.equal(result.error, null);
  assert.equal(result.games[0].name, "Example");
});

test("authenticated catalog search fails closed without a session or client", async () => {
  assert.equal((await searchAuthenticatedGameCatalog("Example", null)).error, "not_configured");
  const client = { auth: { getSession: async () => ({ data: { session: null }, error: null }) } };
  assert.equal((await searchAuthenticatedGameCatalog("Example", client)).error, "unauthorized");
});


test("authenticated catalog search handles session failures and provider errors safely", async () => {
  const sessionErrorClient = {
    auth: { getSession: async () => ({ data: { session: null }, error: new Error("session unavailable") }) },
    functions: { invoke: async () => { throw new Error("must not invoke"); } }
  };
  assert.equal((await searchAuthenticatedGameCatalog("Example", sessionErrorClient)).error, "unauthorized");

  const missingTokenClient = {
    auth: { getSession: async () => ({ data: { session: {} }, error: null }) },
    functions: { invoke: async () => { throw new Error("must not invoke"); } }
  };
  assert.equal((await searchAuthenticatedGameCatalog("Example", missingTokenClient)).error, "unauthorized");

  const providerErrorClient = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test-token" } }, error: null }) },
    functions: { invoke: async () => ({ data: null, error: new Error("function unavailable") }) }
  };
  assert.equal((await searchAuthenticatedGameCatalog("Example", providerErrorClient)).error, "catalog_unavailable");

  const thrownClient = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test-token" } }, error: null }) },
    functions: { invoke: async () => { throw new Error("network failure"); } }
  };
  assert.equal((await searchAuthenticatedGameCatalog("Example", thrownClient)).error, "catalog_unavailable");
});

test("authenticated catalog search rejects malformed provider payloads", async () => {
  const client = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test-token" } }, error: null }) },
    functions: { invoke: async () => ({ data: { games: "not-an-array" }, error: null }) }
  };
  assert.equal((await searchAuthenticatedGameCatalog("Example", client)).error, "invalid_response");
});


import { askGamingAssistant } from "../src/core/auth.js";

test("gaming assistant rejects empty prompts and missing sessions safely", async () => {
  assert.equal((await askGamingAssistant({ message: " " }, null)).error, "unauthorized");
  const client = { auth: { getSession: async () => ({ data: { session: { access_token: "test" } }, error: null }) } };
  assert.equal((await askGamingAssistant({ message: " " }, client)).error, "invalid_message");
  const noSession = { auth: { getSession: async () => ({ data: { session: null }, error: null }) } };
  assert.equal((await askGamingAssistant({ message: "Hallo" }, noSession)).error, "unauthorized");
});

test("gaming assistant handles unavailable endpoints and thrown network errors", async () => {
  const session = { auth: { getSession: async () => ({ data: { session: { access_token: "test" } }, error: null }) } };
  const missingEndpoint = { ...session, functions: { invoke: async () => ({ data: null, error: { context: { status: 404 } } }) } };
  assert.equal((await askGamingAssistant({ message: "Hallo" }, missingEndpoint)).error, "ai_not_configured");
  const networkFailure = { ...session, functions: { invoke: async () => { throw new Error("offline"); } } };
  assert.equal((await askGamingAssistant({ message: "Hallo" }, networkFailure)).error, "ai_unavailable");
});

test("gaming assistant returns only a valid answer string", async () => {
  const client = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test" } }, error: null }) },
    functions: { invoke: async (_name, options) => {
      assert.equal(options.body.message, "Hallo");
      return { data: { answer: "  Willkommen!  " }, error: null };
    } }
  };
  assert.deepEqual(await askGamingAssistant({ message: " Hallo " }, client), { answer: "Willkommen!" });
});


test("authentication input validation safely handles null and non-object input", () => {
  for (const input of [null, [], "player@example.com", 42]) {
    assert.equal(validateAuthInput(input).valid, false);
  }
  assert.equal(validateAuthInput({ email: "player@example.com", password: 42 }).valid, false);
  assert.equal(validateAuthInput({ email: "player@example.com", confirmPassword: 42 }).valid, false);
});

test("account helpers reject malformed input without throwing", async () => {
  const client = {
    auth: {
      signUp: async () => ({ data: { user: { id: "test" } }, error: null }),
      signInWithPassword: async () => ({ data: { user: { id: "test" } }, error: null })
    }
  };
  assert.ok((await registerAccount(client, null)).error);
  assert.ok((await signInAccount(client, null)).error);
  assert.equal((await askGamingAssistant(null, null)).error, "unauthorized");
});


test("login and registration require a non-empty valid password", async () => {
  const calls = [];
  const client = { auth: {
    signUp: async payload => { calls.push(["signUp", payload]); return { error: null }; },
    signInWithPassword: async payload => { calls.push(["signIn", payload]); return { error: null }; }
  } };
  assert.equal(validateAuthInput({ email: "player@example.com" }, { requirePassword: true }).valid, false);
  assert.equal(validateAuthInput({ email: "player@example.com", password: "" }, { requirePassword: true }).valid, false);
  assert.ok((await registerAccount(client, { email: "player@example.com" })).error);
  assert.ok((await signInAccount(client, { email: "player@example.com" })).error);
  assert.equal(calls.length, 0);
  const originalWindow = globalThis.window;
  globalThis.window = { location: { origin: "https://example.test", pathname: "/app/" } };
  try {
    await registerAccount(client, { email: "player@example.com", password: "securepass", confirmPassword: "securepass" });
    await signInAccount(client, { email: "player@example.com", password: "securepass" });
    assert.equal(calls.length, 2);
    assert.equal(calls[0][1].options.emailRedirectTo, "https://example.test/app/");
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});


test("password update rejects malformed values and missing clients without calling the provider", async () => {
  let calls = 0;
  const client = { auth: { updateUser: async () => { calls += 1; return { error: null }; } } };
  for (const [password, confirmation] of [
    ["short", "short"],
    [42, 42],
    ["securepass", 42],
    ["securepass", "different"],
    [null, null]
  ]) {
    assert.ok((await updateAccountPassword(client, password, confirmation)).error);
  }
  assert.ok((await updateAccountPassword(null, "securepass", "securepass")).error);
  assert.equal(calls, 0);
});

test("password update sends only a matching valid string password", async () => {
  let payload = null;
  const client = { auth: { updateUser: async value => { payload = value; return { error: null }; } } };
  const result = await updateAccountPassword(client, "securepass", "securepass");
  assert.equal(result.error, null);
  assert.deepEqual(payload, { password: "securepass" });
});


test("authentication email validation rejects non-string values without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; return "player@example.com"; } };
  assert.equal(validateAuthInput({ email: hostile }).valid, false);
  assert.equal(validateAuthInput({ email: null }).valid, false);
  assert.equal(coerced, false);
});

test("remote gaming assistant sends only bounded sanitized context", async () => {
  let sent = null;
  const client = {
    auth: { getSession: async () => ({ data: { session: { access_token: "test" } }, error: null }) },
    functions: { invoke: async (_name, options) => {
      sent = options.body;
      return { data: { answer: "OK" }, error: null };
    } }
  };
  const games = Array.from({ length: 510 }, (_, index) => ({ name: "Game " + index, privateNote: "not sent" }));
  const result = await askGamingAssistant({
    message: " Hallo ",
    context: {
      profile: { name: "Spieler", email: "private@example.com", address: "private address" },
      games,
      rank: { level: 4, title: "Rekrut", totalXp: 1200, secret: "not sent" },
      history: Array.from({ length: 20 }, (_, index) => ({ title: "Event " + index, occurredAt: "2026-01-01", privateData: "not sent" })),
      privatePayload: "not sent"
    }
  }, client);
  assert.deepEqual(result, { answer: "OK" });
  assert.equal(sent.message, "Hallo");
  assert.equal(sent.context.games.length, 500);
  assert.equal(sent.context.history.length, 5);
  assert.equal(sent.context.profile.email, undefined);
  assert.equal(sent.context.profile.address, undefined);
  assert.equal(sent.context.games[0].privateNote, undefined);
  assert.equal(sent.context.rank.secret, undefined);
  assert.equal(sent.context.privatePayload, undefined);
});

test("remote gaming assistant rejects non-string prompts and maps rate limits", async () => {
  const session = { auth: { getSession: async () => ({ data: { session: { access_token: "test" } }, error: null }) } };
  assert.equal((await askGamingAssistant({ message: { toString: () => "Hallo" } }, session)).error, "invalid_message");
  const limited = { ...session, functions: { invoke: async () => ({ data: null, error: { context: { status: 429 } } }) } };
  assert.equal((await askGamingAssistant({ message: "Hallo" }, limited)).error, "ai_rate_limited");
});
