/** Shared validation for locally stored and imported scan-map pins. */
export function isValidScanMapPin(pin) {
  return Boolean(pin && typeof pin === "object" && !Array.isArray(pin) &&
    Number.isFinite(pin.x) && pin.x >= 0 && pin.x <= 1 &&
    Number.isFinite(pin.y) && pin.y >= 0 && pin.y <= 1 &&
    typeof pin.label === "string" && pin.label.trim().length > 0 && pin.label.length <= 80 &&
    (pin.gameId === undefined || (typeof pin.gameId === "string" && pin.gameId.length <= 120 && pin.gameId.trim() === pin.gameId)) &&
    (pin.gameName === undefined || (typeof pin.gameName === "string" && pin.gameName.length <= 100)) &&
    (pin.createdAt === undefined || (typeof pin.createdAt === "string" && Number.isFinite(Date.parse(pin.createdAt)))));
}
