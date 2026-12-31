import test from "node:test";
import assert from "node:assert/strict";
import { getAuthErrorMessage } from "../src/core/auth.js";

test("authentication error mapping never coerces malformed values", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("unsafe coercion"); } };
  assert.doesNotThrow(() => getAuthErrorMessage(hostile));
  assert.equal(getAuthErrorMessage(hostile), "Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es später erneut.");
  assert.equal(getAuthErrorMessage({ code: hostile, message: hostile }), "Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es später erneut.");
  assert.equal(getAuthErrorMessage({ code: "invalid_credentials" }), "E-Mail-Adresse oder Passwort ist nicht korrekt.");
  assert.equal(coerced, false);
});

test("authentication validation errors expose only a string message", () => {
  assert.equal(getAuthErrorMessage({ code: "auth_validation", message: "Bitte erneut prüfen." }), "Bitte erneut prüfen.");
  assert.equal(getAuthErrorMessage({ code: "auth_validation", message: { toString() { throw new Error("unsafe"); } } }), "Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es später erneut.");
});
