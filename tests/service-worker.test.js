import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const appShellSource = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const indexSource = await readFile(new URL("../index.html", import.meta.url), "utf8");

function cachedPaths() {
  const match = appShellSource.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  assert.ok(match, "Service worker must declare its app shell");
  return [...match[1].matchAll(/"([^"]+)"/g)].map(item => item[1]);
}

test("all local JavaScript modules referenced by the app are in the offline app shell", async () => {
  const cached = new Set(cachedPaths());
  const entryFiles = ["./src/app.js", "./src/core/scan-map.js", "./src/core/scan-ocr.js"];
  for (const entry of entryFiles) {
    assert.ok(cached.has(entry), `${entry} must be cached`);
    const source = await readFile(new URL(`../${entry.slice(2)}`, import.meta.url), "utf8");
    const imports = [...source.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)["'](\.[^"']+)["']/g)];
    for (const imported of imports) {
      const resolved = new URL(imported[1], `https://app.example/v2/${entry.slice(2)}`);
      const relativePath = "./" + resolved.pathname.split("/v2/")[1];
      assert.ok(cached.has(relativePath), `${entry} imports ${relativePath}, which must be cached`);
    }
  }
});

test("index module entry points are present in the service-worker cache", () => {
  const cached = new Set(cachedPaths());
  const scripts = [...indexSource.matchAll(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/g)];
  for (const script of scripts) assert.ok(cached.has(script[1]), `${script[1]} must be cached`);
});

test("app version, service-worker cache and visible build label stay aligned", async () => {
  const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = indexSource;
  const appVersion = appSource.match(/version:\s*"([0-9.]+)"/)?.[1];
  const cacheVersion = appShellSource.match(/gamer-place-shell-v([0-9.]+)/)?.[1];
  const visibleVersion = html.match(/GAMER PLACE <span>VERSION ([0-9.]+)<\/span>/)?.[1];
  assert.ok(appVersion, "app must declare a version");
  assert.equal(cacheVersion, appVersion, "service-worker cache version must match app version");
  assert.equal(visibleVersion, appVersion, "visible build label must match app version");
});

test("local backup exports and restores rank progress with validation", async () => {
  const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const backupSource = await readFile(new URL("../src/core/backup.js", import.meta.url), "utf8");
  const key = '"gamer-place-rank-state"';
  const occurrences = appSource.split(key).length - 1;
  assert.ok(occurrences >= 2, "rank state must be included in export and restore");
  assert.match(backupSource, /Der Rang- und XP-Stand im Backup ist ungültig/);
  const restoreBody = appSource.slice(appSource.indexOf("async function importLocalBackup"), appSource.indexOf("function readFeedback"));
  assert.match(restoreBody, /renderRank\(\)/, "restoring a backup must refresh the visible rank and XP display");
});


test("open modal dialogs keep keyboard focus inside the active dialog", async () => {
  const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(appSource, /event\.key !== "Tab"/);
  assert.match(appSource, /\.modal-backdrop:not\(\[hidden\]\) \[role='dialog'\]/);
  assert.match(appSource, /event\.shiftKey/);
  assert.match(appSource, /last\.focus\(\)/);
  assert.match(appSource, /first\.focus\(\)/);
});


test("scan map ignores damaged pins, removes visible entries correctly and limits each image to 500 pins", async () => {
  const mapSource = await readFile(new URL("../src/core/scan-map.js", import.meta.url), "utf8");
  const pinValidationSource = await readFile(new URL("../src/core/scan-map-data.js", import.meta.url), "utf8");
  assert.match(pinValidationSource, /Number\\.isFinite\\(pin\\.x\\)/);
  assert.match(pinValidationSource, /Number\\.isFinite\\(pin\\.y\\)/);
  assert.match(pinValidationSource, /normalizeScanMapPins/);
  assert.match(pinValidationSource, /removeScanMapPin/);
  assert.match(mapSource, /normalizeScanMapPins\\(allPins\\[activeFingerprint\\]\\)/);
  assert.match(mapSource, /removeScanMapPin\\(latest\\[activeFingerprint\\], index\\)/);
  assert.match(pinValidationSource, /slice\\(0, 500\\)/);
  assert.match(mapSource, /pins\\.length >= 500/);
});


test("closing app dialogs restores keyboard focus to the opener", async () => {
  const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(appSource, /modalReturnFocus: new Map\(\)/);
  assert.match(appSource, /app\.modalReturnFocus\.set\(id, document\.activeElement\)/);
  assert.match(appSource, /returnTarget\?\.isConnected/);
  assert.match(appSource, /returnTarget\.focus\(\)/);
  for (const id of ["tutorial-modal", "profile-modal", "game-modal", "feedback-modal", "diagnostics-modal"]) {
    assert.match(appSource, new RegExp(`hideAppModal\\("${id}"\\)`));
  }
});

test("every local app-shell resource exists in the repository", async () => {
  for (const resource of cachedPaths()) {
    if (resource === "./") continue;
    const relative = resource.replace(/^\.\//, "");
    await assert.doesNotReject(
      readFile(new URL(`../${relative}`, import.meta.url)),
      `${resource} must exist before it is precached`
    );
  }
});

test("all local JavaScript imports under src are included in the offline app shell", async () => {
  const cached = new Set(cachedPaths());
  const sourceFiles = ["src/app.js"];
  const coreEntries = await (await import("node:fs/promises")).readdir(new URL("../src/core/", import.meta.url), { withFileTypes: true });
  for (const entry of coreEntries) {
    if (entry.isFile() && entry.name.endsWith(".js")) sourceFiles.push("src/core/" + entry.name);
  }

  for (const relativePath of sourceFiles) {
    const source = await readFile(new URL("../" + relativePath, import.meta.url), "utf8");
    const imports = [...source.matchAll(/(?:from\\s*|import\\s*)["'](\\.[^"']+)["']/g)];
    for (const imported of imports) {
      const resolved = new URL(imported[1], "https://app.example/" + relativePath);
      const cachedPath = "./" + resolved.pathname.slice(1);
      assert.ok(cached.has(cachedPath), relativePath + " imports " + cachedPath + ", which must be cached");
    }
  }
});
