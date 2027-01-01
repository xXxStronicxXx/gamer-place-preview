import test from "node:test";
import assert from "node:assert/strict";

test("OCR module can be imported without a browser document", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
  try {
    delete globalThis.document;
    await assert.doesNotReject(() => import("../src/core/scan-ocr.js"));
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "document", descriptor);
  }
});
