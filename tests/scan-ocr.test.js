import test from "node:test";
import assert from "node:assert/strict";
import { getOcrImageSource, isOcrImageReady, normalizeOcrText } from "../src/core/scan-ocr.js";

test("OCR module can be imported without a browser document", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
  try {
    delete globalThis.document;
    await assert.doesNotReject(() => import("../src/core/scan-ocr.js?no-document"));
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "document", descriptor);
  }
});

test("OCR text is normalized and bounded", () => {
  assert.equal(normalizeOcrText("  Karte\nFundort  "), "Karte\nFundort");
  assert.equal(normalizeOcrText(null), "");
  assert.equal(normalizeOcrText("x".repeat(12000)).length, 10000);
});

test("OCR image source prefers the browser-resolved current source", () => {
  assert.equal(getOcrImageSource({ currentSrc: "https://example.test/current.png", src: "fallback.png" }), "https://example.test/current.png");
  assert.equal(getOcrImageSource({ src: "fallback.png" }), "fallback.png");
  assert.equal(getOcrImageSource(null), "");
});

test("OCR image readiness rejects missing, hidden, and unloaded images", () => {
  assert.equal(isOcrImageReady(null), false);
  assert.equal(isOcrImageReady({ src: "", complete: true, naturalWidth: 10, naturalHeight: 10 }), false);
  assert.equal(isOcrImageReady({ src: "map.png", complete: false, naturalWidth: 10, naturalHeight: 10 }), false);
  assert.equal(isOcrImageReady({ src: "map.png", complete: true, naturalWidth: 0, naturalHeight: 10 }), false);
  assert.equal(isOcrImageReady({ src: "map.png", complete: true, naturalWidth: 10, naturalHeight: 10, closest: () => ({}) }), false);
  assert.equal(isOcrImageReady({ src: "map.png", complete: true, naturalWidth: 10, naturalHeight: 10, closest: () => null }), true);
});
