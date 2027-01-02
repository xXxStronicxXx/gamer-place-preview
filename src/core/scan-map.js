import { isSupportedScanImage } from "./smart-sync.js";
import { getScanMapImageLayout, getScanMapImagePoint, normalizeScanMapPinGroups, normalizeScanMapPins, removeScanMapPin } from "./scan-map-data.js";
import { readJson, writeJson } from "./storage.js";

const PINS_KEY = "gamer-place-scan-map-pins";

export function readScanMapPins() {
  return normalizeScanMapPinGroups(readJson(PINS_KEY, {}));
}

export function initScanMap(picker) {
  const workbench = document.querySelector("#sync-map-workbench");
  const stage = document.querySelector("#sync-map-stage");
  const image = document.querySelector("#sync-map-image");
  const markerLayer = document.querySelector("#sync-map-pins");
  const pinList = document.querySelector("#sync-map-pin-list");
  const ocrLabel = document.querySelector("#sync-ocr-pin-label");
  const gameSelect = document.querySelector("#sync-map-game");
  if (!picker || !workbench || !stage || !image || !markerLayer || !pinList) return;
  let activeFingerprint = "";
  let objectUrl = "";

  function refreshGameOptions() {
    if (!gameSelect) return;
    const selected = gameSelect.value;
    const saved = readJson("gamer-place-demo-games", []);
    const games = Array.isArray(saved) ? saved.slice(0, 2000) : [];
    gameSelect.replaceChildren(new Option("Kein Spiel zugeordnet", ""));
    games.slice(0, 2000).forEach(game => { if (game && typeof game.id === "string" && typeof game.name === "string") gameSelect.add(new Option(game.name, game.id)); });
    if (games.some(game => game?.id === selected)) gameSelect.value = selected;
  }

  gameSelect?.addEventListener("focus", refreshGameOptions);
  window.addEventListener("focus", refreshGameOptions);

  function renderPins() {
    const layout = getScanMapImageLayout(image);
    const imageBounds = image.getBoundingClientRect();
    const stageBounds = stage.getBoundingClientRect();
    if (layout && stageBounds.width && stageBounds.height) {
      markerLayer.style.left = (imageBounds.left - stageBounds.left - stage.clientLeft + layout.left) + "px";
      markerLayer.style.top = (imageBounds.top - stageBounds.top - stage.clientTop + layout.top) + "px";
      markerLayer.style.width = layout.width + "px";
      markerLayer.style.height = layout.height + "px";
    } else {
      markerLayer.style.left = "0px";
      markerLayer.style.top = "0px";
      markerLayer.style.width = "0px";
      markerLayer.style.height = "0px";
    }
    const allPins = readScanMapPins();
    const pins = normalizeScanMapPins(allPins[activeFingerprint]);
    markerLayer.replaceChildren();
    pinList.replaceChildren();
    pins.forEach((pin, index) => {
      const marker = document.createElement("span");
      marker.className = "sync-map-marker";
      marker.style.left = (pin.x * 100) + "%";
      marker.style.top = (pin.y * 100) + "%";
      marker.textContent = String(index + 1);
      markerLayer.append(marker);
      const row = document.createElement("div");
      row.className = "sync-map-pin-row";
      const label = document.createElement("span");
      label.textContent = (index + 1) + ". " + pin.label + (pin.gameName ? " · " + pin.gameName : "");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Entfernen";
      remove.addEventListener("click", () => {
        const latest = readScanMapPins();
        latest[activeFingerprint] = removeScanMapPin(latest[activeFingerprint], index);
        if (writeJson(PINS_KEY, latest)) renderPins();
        else window.alert("Der Karten-Pin konnte nicht entfernt werden. Der Gerätespeicher ist möglicherweise voll.");
      });
      row.append(label, remove);
      pinList.append(row);
    });
  }

  picker.addEventListener("change", () => {
    const file = Array.from(picker.files || []).reverse().find(isSupportedScanImage);
    if (!file) return;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    activeFingerprint = [file.name, file.size, file.type, file.lastModified || 0].join(":").toLowerCase();
    image.src = objectUrl;
    workbench.hidden = false;
    refreshGameOptions();
    renderPins();
  });

  image.addEventListener("load", renderPins);
  window.addEventListener("resize", renderPins);
  window.addEventListener("pagehide", () => { if (objectUrl) URL.revokeObjectURL(objectUrl); }, { once: true });

  stage.addEventListener("click", event => {
    if (!activeFingerprint) return;
    const point = getScanMapImagePoint(image, event.clientX, event.clientY);
    if (!point) return;
    const { x, y } = point;
    const suggestedLabel = ocrLabel?.value.trim() || "";
    const label = window.prompt("Wie heißt dieser Fundort oder Sammelpunkt?", suggestedLabel);
    if (!label || !label.trim()) return;
    const allPins = readScanMapPins();
    const pins = normalizeScanMapPins(allPins[activeFingerprint]);
    if (pins.length >= 500) { window.alert("Für dieses Bild sind maximal 500 Karten-Pins möglich."); return; }
    const gameId = gameSelect?.value || "";
    const gameName = gameSelect?.selectedOptions?.[0]?.textContent || "";
    allPins[activeFingerprint] = [...pins, { x, y, label: label.trim().slice(0, 80), gameId, gameName: gameId ? gameName : "", createdAt: new Date().toISOString() }];
    if (writeJson(PINS_KEY, allPins)) { if (ocrLabel) ocrLabel.value = ""; renderPins(); }
    else window.alert("Der Karten-Pin konnte nicht gespeichert werden. Der Gerätespeicher ist möglicherweise voll.");
  });
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
  const picker = document.querySelector("#sync-files");
  initScanMap(picker);
  const camera = document.querySelector("#sync-camera-input");
  camera?.addEventListener("change", () => {
    if (!camera.files?.length || !picker) return;
    const transfer = new DataTransfer();
    Array.from(camera.files).forEach(file => transfer.items.add(file));
    picker.files = transfer.files;
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    camera.value = "";
  });
});
