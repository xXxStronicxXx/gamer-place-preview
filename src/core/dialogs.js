const FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export function getTopmostDialog(dialogs = []) {
  return [...dialogs].reverse().find(dialog => dialog && dialog.hidden !== true) || null;
}

export function getDialogFocusableElements(dialog) {
  if (!dialog || typeof dialog.querySelectorAll !== "function") return [];
  return [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)].filter(node =>
    !node.hidden && (!node.getClientRects || node.getClientRects().length > 0)
  );
}

export function trapDialogTab(event, dialog, activeElement) {
  if (event?.key !== "Tab" || !dialog) return false;
  const focusable = getDialogFocusableElements(dialog);
  if (!focusable.length) {
    event.preventDefault();
    dialog.setAttribute?.("tabindex", "-1");
    dialog.focus?.();
    return true;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (activeElement === first || !dialog.contains?.(activeElement))) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && (activeElement === last || !dialog.contains?.(activeElement))) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}
