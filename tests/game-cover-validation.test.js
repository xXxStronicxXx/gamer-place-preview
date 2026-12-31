import test from "node:test";
import assert from "node:assert/strict";
import { validateGameCover } from "../src/core/validation.js";

test("game cover validation accepts an empty optional cover", () => {
  assert.deepEqual(validateGameCover(""), { valid: true, value: "" });
});

test("game cover validation accepts canonical base64 image data URLs", () => {
  for (const mime of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(validateGameCover(`data:${mime};base64,AAECAw==`).valid, true);
  }
});

test("game cover validation rejects empty, malformed and non-canonical base64 payloads", () => {
  const invalid = [
    "data:image/png;base64,",
    "data:image/png;base64,abc",
    "data:image/png;base64,AA=A",
    "data:image/png;base64,AAECAw==extra",
    "data:image/gif;base64,AAECAw==",
    "not-an-image"
  ];
  for (const value of invalid) assert.equal(validateGameCover(value).valid, false, value);
});

test("game cover validation enforces the documented encoded-size ceiling", () => {
  const tooLarge = "data:image/png;base64," + "A".repeat(477868);
  assert.equal(validateGameCover(tooLarge).valid, false);
});


test("game cover rejects oversized payloads before base64 validation", () => {
  const result = validateGameCover("data:image/png;base64," + "A".repeat(2_000_000));
  assert.equal(result.valid, false);
  assert.match(result.message, /350 KB/);
});
