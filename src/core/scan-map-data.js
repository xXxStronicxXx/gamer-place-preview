/** Shared validation for locally stored and imported scan-map pins. */
export function isValidScanMapPin(pin) {
  return Boolean(pin && typeof pin === "object" && !Array.isArray(pin) &&
    Number.isFinite(pin.x) && pin.x >= 0 && pin.x <= 1 &&
    Number.isFinite(pin.y) && pin.y >= 0 && pin.y <= 1 &&
    typeof pin.label === "string" && pin.label.length > 0 && pin.label.length <= 80 && pin.label.trim().length > 0 &&
    (pin.gameId === undefined || (typeof pin.gameId === "string" && pin.gameId.length <= 120 && pin.gameId.trim() === pin.gameId)) &&
    (pin.gameName === undefined || (typeof pin.gameName === "string" && pin.gameName.length <= 100)) &&
    (pin.createdAt === undefined || (typeof pin.createdAt === "string" && pin.createdAt.length <= 64 && Number.isFinite(Date.parse(pin.createdAt)))));
}

/** Return exactly the bounded, valid pins that the map UI renders. */
export function normalizeScanMapPins(pins) {
  return Array.isArray(pins) ? pins.slice(0, 10000).filter(isValidScanMapPin).slice(0, 500) : [];
}

/** Remove a rendered pin by its visible index, not its raw-storage index. */
export function removeScanMapPin(pins, index) {
  const visiblePins = normalizeScanMapPins(pins);
  if (!Number.isSafeInteger(index) || index < 0 || index >= visiblePins.length) return visiblePins;
  return visiblePins.filter((_, position) => position !== index);
}

/** Normalize the complete local map index to the same bounds used by backups. */
export function normalizeScanMapPinGroups(groups) {
  if (!groups || typeof groups !== "object" || Array.isArray(groups)) return {};
  const normalized = Object.create(null);
  const seen = new Set();
  let totalPins = 0;
  let inspectedGroups = 0;
  for (const fingerprint in groups) {
    if (!Object.prototype.hasOwnProperty.call(groups, fingerprint)) continue;
    inspectedGroups += 1;
    if (inspectedGroups > 2000) break;
    const pins = groups[fingerprint];
    if (!fingerprint.trim() || fingerprint.trim() !== fingerprint ||
      fingerprint.length > 500 || seen.has(fingerprint.toLowerCase()) || !Array.isArray(pins)) continue;
    const remainingPinBudget = 10000 - totalPins;
    if (remainingPinBudget <= 0) break;
    const inspectedPins = Math.min(pins.length, remainingPinBudget);
    seen.add(fingerprint.toLowerCase());
    const validPins = pins.slice(0, inspectedPins).filter(isValidScanMapPin).slice(0, 500);
    normalized[fingerprint] = validPins;
    totalPins += inspectedPins;
  }
  return normalized;
}
