import test from "node:test";
import assert from "node:assert/strict";
import { getTopmostDialog, getDialogFocusableElements, trapDialogTab } from "../src/core/dialogs.js";

function node(name, visible = true) {
  return { name, hidden: false, getClientRects: () => visible ? [{}] : [], focused: false, focus() { this.focused = true; } };
}

test("topmost dialog is the last visible dialog in document order", () => {
  const first = { hidden: false };
  const hidden = { hidden: true };
  const last = { hidden: false };
  assert.equal(getTopmostDialog([first, hidden, last]), last);
  assert.equal(getTopmostDialog([hidden]), null);
});

test("dialog focusables exclude hidden and disabled controls", () => {
  const visible = node("visible");
  const offscreen = node("offscreen", false);
  const hidden = { hidden: true, getClientRects: () => [{}] };
  const dialog = { querySelectorAll: () => [visible, offscreen, hidden] };
  assert.deepEqual(getDialogFocusableElements(dialog), [visible]);
});

test("tab key wraps focus from the last control to the first", () => {
  const first = node("first"), last = node("last");
  const dialog = { querySelectorAll: () => [first, last], contains: () => true };
  let prevented = false;
  const event = { key: "Tab", shiftKey: false, preventDefault() { prevented = true; } };
  assert.equal(trapDialogTab(event, dialog, last), true);
  assert.equal(prevented, true);
  assert.equal(first.focused, true);
});

test("shift-tab wraps focus from the first control to the last", () => {
  const first = node("first"), last = node("last");
  const dialog = { querySelectorAll: () => [first, last], contains: () => true };
  let prevented = false;
  const event = { key: "Tab", shiftKey: true, preventDefault() { prevented = true; } };
  assert.equal(trapDialogTab(event, dialog, first), true);
  assert.equal(prevented, true);
  assert.equal(last.focused, true);
});

test("tab trap ignores other keys and lets interior tab movement proceed", () => {
  const first = node("first"), middle = node("middle"), last = node("last");
  const dialog = { querySelectorAll: () => [first, middle, last], contains: () => true };
  const event = { key: "Tab", shiftKey: false, preventDefault() { throw new Error("should not prevent"); } };
  assert.equal(trapDialogTab({ key: "Enter" }, dialog, first), false);
  assert.equal(trapDialogTab(event, dialog, middle), false);
});
