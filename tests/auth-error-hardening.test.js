import test from "node:test";
import assert from "node:assert/strict";
import { getAuthErrorMessage, validateAuthInput } from "../src/core/auth.js";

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

test("authentication validation rejects oversized email before normalization", () => {
  assert.equal(validateAuthInput({ email: "a".repeat(255) }).valid, false);
  assert.equal(validateAuthInput({ email: " player@example.com " }).valid, true);
});

test("resend and sign-out handlers recover from rejected network requests", async () => {
  const source = await (await import("node:fs/promises")).readFile(new URL("../src/core/auth.js", import.meta.url), "utf8");
  const resend = source.slice(source.indexOf('resend.addEventListener("click"'), source.indexOf('deleteAccount.addEventListener("click"'));
  const signOut = source.slice(source.indexOf('signOut.addEventListener("click"'), source.indexOf('document.addEventListener("keydown"'));
  for (const handler of [resend, signOut]) {
    assert.match(handler, /catch\s*\(error\)/);
    assert.match(handler, /finally\s*\{/);
    assert.match(handler, /disabled\s*=\s*false/);
  }
});
