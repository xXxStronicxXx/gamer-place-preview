let workerPromise = null;

const MAX_OCR_TEXT_LENGTH = 10000;

export function normalizeOcrText(value) {
  return String(value ?? "").trim().slice(0, MAX_OCR_TEXT_LENGTH);
}

export function getOcrImageSource(image) {
  return String(image?.currentSrc || image?.src || "");
}

export function isOcrImageReady(image) {
  return Boolean(
    image &&
    getOcrImageSource(image) &&
    !image.closest?.("[hidden]") &&
    image.complete !== false &&
    (!("naturalWidth" in image) || image.naturalWidth > 0) &&
    (!("naturalHeight" in image) || image.naturalHeight > 0)
  );
}

async function getOcrWorker(onProgress) {
  if (!workerPromise) {
    workerPromise = import("https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js")
      .then(module => module.createWorker("eng+deu", 1, { logger: message => onProgress?.(message) }))
      .catch(error => { workerPromise = null; throw error; });
  }
  return workerPromise;
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
  const button = document.querySelector("#sync-ocr-start");
  const image = document.querySelector("#sync-map-image");
  const output = document.querySelector("#sync-ocr-output");
  const status = document.querySelector("#sync-ocr-status");
  if (!button || !image || !output || !status) return;

  button.addEventListener("click", async () => {
    if (!isOcrImageReady(image)) {
      status.textContent = "Bitte zuerst ein vollständig geladenes Kartenbild auswählen.";
      return;
    }
    const sourceAtStart = getOcrImageSource(image);
    button.disabled = true;
    output.textContent = "";
    status.textContent = "OCR wird vorbereitet … Beim ersten Start werden Erkennungsdaten geladen.";
    try {
      const worker = await getOcrWorker(message => {
        if (message.status) status.textContent = "Texterkennung: " + message.status + (Number.isFinite(message.progress) ? " · " + Math.round(message.progress * 100) + "%" : "");
      });
      const result = await worker.recognize(image);
      if (getOcrImageSource(image) !== sourceAtStart || !isOcrImageReady(image)) {
        output.textContent = "";
        status.textContent = "Das Kartenbild wurde während der Erkennung gewechselt. Bitte die Texterkennung erneut starten.";
        return;
      }
      const text = normalizeOcrText(result?.data?.text);
      output.textContent = text || "Kein lesbarer Text erkannt. Ein schärferer Screenshot kann helfen.";
      status.textContent = text ? "Texterkennung abgeschlossen. Bitte Ergebnisse selbst prüfen." : "Keine lesbaren Beschriftungen gefunden.";
    } catch (error) {
      status.textContent = "OCR konnte nicht gestartet werden. Bitte Internetverbindung prüfen und erneut versuchen.";
      output.textContent = "";
    } finally {
      button.disabled = false;
    }
  });
});
