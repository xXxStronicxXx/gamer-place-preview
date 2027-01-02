# Gamer Place – Projektstand

Stand: 2027-01-02

## Aktueller Git-Stand

- Repository: `xXxStronicxXx/gamer-place-preview`
- Arbeitszweig: `hardening/cloud-id-type-validation`
- Pull Request: [#1 – Hardening cloud game ID mapping](https://github.com/xXxStronicxXx/gamer-place-preview/pull/1)
- PR-Status: offen, Draft
- `main`: nicht verändert
- Merge und Deployment: nicht ausgeführt und weiterhin nicht freigegeben
- Aktueller Entwicklungsstand auf dem Arbeitszweig: v0.99.30
- Letzter bestätigter Code-HEAD: `e55e7523f8ad7cb4bf3baf9d0e7c37639151692c`

## Aktueller Arbeitsblock: v0.99.30 – Präzise Smart-Sync-Karten-Pins

- Neue Geometrie-Helfer berechnen den sichtbaren Bildbereich bei `object-fit: contain` aus den intrinsischen Bildmaßen.
- Pin-Klicks in Letterbox-Rändern werden ignoriert; gültige Koordinaten werden relativ zum tatsächlichen Bildinhalt normalisiert.
- Marker-Ebene passt sich nach dem Laden des Bildes und bei Fenstergrößenänderungen an den sichtbaren Kartenbereich an.
- Temporäre Object-URLs werden beim Verlassen der Seite freigegeben.
- Neue Regressionstests decken Letterbox-Ränder, Bildgrenzen und normalisierte Eck-/Mittelpunktkoordinaten ab.
- App-Version, sichtbare Anzeige, Offline-Cache und README auf v0.99.30 aktualisiert.
- Der erste PR-CI-Lauf deckte eine zu strenge Testannahme an der unteren Bildkante auf; die Testkoordinate wurde außerhalb des Bildbereichs gesetzt. Der Code ließ den gültigen Randpunkt korrekt zu. Die Testkoordinate wurde korrigiert.
- PR-CI für exakten Code-HEAD `e55e7523f8ad7cb4bf3baf9d0e7c37639151692c`: Run `53283901786` erfolgreich – **386 Tests bestanden, 0 fehlgeschlagen**; App-Dateiprüfung erfolgreich, Deploy übersprungen.
- Push-CI für denselben HEAD war zum Zeitpunkt dieser Statuspflege noch ausstehend.

## Zuvor umgesetzt: v0.99.29 – Smart-Sync-OCR

- OCR wird nur gestartet, wenn ein sichtbares und vollständig geladenes Kartenbild vorliegt.
- Ein Bildwechsel während der Erkennung verwirft das Ergebnis, damit keine Beschriftungen der vorherigen Karte übernommen werden.
- OCR-Ausgabe wird nach dem Trimmen auf 10.000 Zeichen begrenzt.
- Vier Regressionstests ergänzen die bestehende Importprüfung: Textbegrenzung, aktuelle Bildquelle, fehlendes/unsichtbares/nicht geladenes Bild.
- `src/app.js`, sichtbare Versionsanzeige, Service-Worker-Cache und README auf v0.99.29 aktualisiert.
- CI-Lauf 1126 (Run-ID `53283499758`) und PR-Lauf 1127 (Run-ID `53283506066`) für Code-HEAD `c9f96f3eb1ee1376600e3fa4dbcafc70a7c04f8f`: jeweils **384 Tests bestanden, 0 fehlgeschlagen**; App-Dateiprüfung erfolgreich, Deploy-Job übersprungen. Die anschließende Statuspflege ist eine reine Dokumentationsänderung.

## Letzter bestätigter Qualitätsstand

- CI-Lauf 1114 (Run-ID `53283012028`) für exakten HEAD `4ea3966c5fd8440f6f28c6cc58ea43d1ed9a321d`: **381 Tests bestanden, 0 fehlgeschlagen**; App-Dateiprüfung erfolgreich. Darin enthalten sind fünf neue Regressionstests für den lokalen Gamer-Assistant-Function-Kandidaten. Deploy-Job übersprungen; keine Supabase-Änderung und kein Deployment.

- CI-Lauf 1099 (Run-ID `53282835434`) für exakten HEAD `2f78eba496a990cb62f74f9ca99bbe17806bfa66`: **376 Tests bestanden, 0 fehlgeschlagen**; App-Dateiprüfung einschließlich JavaScript-Syntax und Manifest-JSON erfolgreich. Deploy-Job übersprungen; es wurde nichts veröffentlicht.
- Der vorherige CI-Lauf 1097 hatte fünf Versionsabgleichstests fehlschlagen lassen, weil `src/app.js` noch `0.99.27` meldete, während der Service Worker bereits `0.99.28` nutzte. Die App-Version wurde korrigiert und der nachfolgende Lauf 1099 bestätigte alle Tests.

- CI-Lauf 1091 (Run-ID `53094559516`) für v0.99.27: 376 Tests, 373 bestanden und 3 fehlgeschlagen. Zwei Assistant-Tests verwendeten History-Ereignisse ohne gültigen Zeitstempel; ein Antworttest deckte ab, dass führende Leerzeichen die 4.000-Zeichen-Grenze unnötig verkürzten. Diese drei Ursachen wurden im v0.99.28-Block korrigiert; der neue CI-Lauf steht noch aus.

- v0.99.21: 376 Tests bestanden, 0 Fehler.
- v0.99.22: GitHub-Push-Workflow Nr. 1023 (Run-ID `53088556453`) wurde durch einen neueren Push abgebrochen.
- Der nachfolgende Lauf Nr. 1025 (Run-ID `53088970370`) wurde ebenfalls durch den nächsten Entwicklungsblock abgebrochen.
- Der Lauf Nr. 1037 (Run-ID `53089060511`) für v0.99.23 wurde ausgeführt: 378 Tests, davon 374 bestanden und 4 fehlgeschlagen. Die vier Fehler waren ausschließlich veraltete, fest auf v0.99.21 codierte Versionsassertionen in vier Game-Hub-/Bibliotheks-Testdateien; die übrigen 374 Tests einschließlich der neuen Kalender-Regressionstests bestanden.
- Die vier Versionsassertionen wurden anschließend so umgebaut, dass sie die App-Version dynamisch auslesen und den Service-Worker-Cache dagegen prüfen. Alle vier Dateien wurden nach dem Schreiben erneut von GitHub gelesen und verifiziert.
- Für den korrigierten Stand liegt noch kein neuer Workflow-Lauf vor. Nächster Schritt: aktuellen Push-Lauf abrufen und vollständige Testergebnisse sowie App-Dateiprüfung dokumentieren.

## Zuletzt umgesetzt: v0.99.28 – Assistant-Regressionskorrektur

- Lokale Function-Kandidatenprüfung ergänzt: gestreamte Request-Grenze, JWT-/Origin-Vertrag, strikte numerische Rangwerte, serverseitiger API-Key und echte Antwort-Zeilenumbrüche werden automatisiert geprüft.
- CI-Lauf 1114 bestätigte 381/381 Tests und App-Dateiprüfung; Deploy übersprungen.


- Nachträgliche Versionsprüfung: `src/app.js`, sichtbare Version und Service-Worker-Cache stimmen jetzt auf `0.99.28` überein.
- CI-Lauf 1099 bestätigte 376/376 Tests sowie die App-Dateiprüfung; kein Deployment.


- Assistant-Testfixtures enthalten gültige Zeitstempel und entsprechen der strengen History-Prüfung.
- Assistant-Antworten werden nach trimmen auf 4.000 Zeichen begrenzt; gültiger Antwortinhalt wird vollständig ausgeschöpft.
- Sichtbare App-Version und Service-Worker-Cache auf v0.99.28 angehoben.
- CI-Lauf für diesen Stand noch ausstehend.

## Zuletzt umgesetzt: v0.99.27 – UTF-8-Backup-Größenprüfung

- Backup-Text wird anhand seiner tatsächlichen UTF-8-Byte-Größe begrenzt, nicht nur anhand der UTF-16-Zeichenlänge.
- Die Byte-Prüfung bricht beim Überschreiten des Limits frühzeitig ab, ohne eine zusätzliche Byte-Kopie zu erzeugen.
- Regressionstest ergänzt, der mehrbyteige Zeichen über dem Limit abweist.
- App-Version, sichtbare Versionsanzeige, Offline-Cache und README auf v0.99.27 aktualisiert.
- Alle geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und inhaltlich geprüft.

## Zuletzt umgesetzt: v0.99.26 – Begrenzte Assistant-Antworten

- Assistant-Antworten mit mehr als 12.000 Rohzeichen werden abgewiesen.
- Akzeptierte Antworttexte werden vor dem Trimmen auf 4.000 Zeichen begrenzt.
- Regressionstest deckt zu große Antworten und die Begrenzung gültiger Antworten ab.
- App-Version, sichtbare Versionsanzeige, Offline-Cache und README auf v0.99.26 aktualisiert.
- Alle geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und verifiziert.

## Zuletzt umgesetzt: v0.99.25 – Begrenzte Assistant-Anfragen

- Gaming-Assistant-Prompts werden vor Trimmen auf maximal 2.000 Rohzeichen begrenzt; akzeptierte Eingaben werden auf 500 Zeichen gekürzt.
- Regressionstests prüfen frühe Ablehnung übergroßer Prompts ohne Session-Aufruf sowie die exakte Begrenzung gültiger Anfragen.
- App-Version, sichtbare Versionsanzeige, Offline-Cache und README auf v0.99.25 aktualisiert.
- Alle geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und verifiziert.

## Zuletzt umgesetzt: v0.99.24 – Assistant-Kontext

- Der Gaming Assistant wählt jetzt selbst die fünf neuesten gültigen History-Einträge aus den ersten 500 geprüften Einträgen aus.
- Unmögliche Kalenderdaten werden vor Übergabe an den Assistant verworfen.
- Gemeinsame strenge Zeitstempelprüfung aus `src/core/history.js` wird wiederverwendet.
- Regressionstest ergänzt: neueste fünf Aktivitäten werden unabhängig von der Eingabereihenfolge gewählt; 31. Februar wird ausgeschlossen.
- App-Version, sichtbare Versionsanzeige, Offline-Cache und README auf v0.99.24 aktualisiert.
- Die geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und verifiziert.

## Zuletzt umgesetzt: v0.99.23 + CI-Korrektur

- Vier ältere Game-Hub-/Bibliotheks-Tests hatten noch die Versionsnummer v0.99.21 fest einprogrammiert. Diese Tests wurden auf dynamischen Abgleich zwischen App-Version und Service-Worker-Cache umgestellt, damit zukünftige Versionssprünge nicht erneut vier veraltete Testfehler auslösen.
- Betroffene Dateien: `tests/game-hub-hero.test.js`, `tests/game-hub-navigation.test.js`, `tests/game-hub-overview.test.js`, `tests/game-library-overview.test.js`.
- Der erste CI-Lauf für v0.99.23 meldete 374/378 bestanden; alle vier Fehlschläge waren diese veralteten Versionsassertionen. Die Korrektur ist gespeichert und nachgelesen; der korrigierte CI-Lauf steht noch aus.

## Zuletzt umgesetzt: v0.99.23

- Die Cloud-Vorschau verwendet für Gaming-History-Einträge jetzt dieselbe strenge ISO-Kalenderdatenprüfung wie History und Statistiken.
- Unmögliche Datumswerte wie der 31. Februar werden ausgelassen statt auf einen anderen Tag verschoben.
- Gültige Schaltjahrestage bleiben erlaubt; numerische Unix-Zeitstempel bleiben kompatibel.
- Regressionstest in `tests/cloud-mapping-validation.test.js` ergänzt.
- App-Version, sichtbare Versionsanzeige, Offline-Cache und README auf v0.99.23 aktualisiert.
- Alle sechs geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und inhaltlich verifiziert.

## Zuvor umgesetzt: v0.99.22

- Strenge Kalenderdatenprüfung aus der Gaming-History als gemeinsame Funktion exportiert.
- Gaming-Statistiken und Spielsession-Listen verwenden dieselbe Prüfung.
- Unmögliche ISO-Kalenderdaten wie der 31. Februar werden auch bei direkter Statistik-Auswertung nicht als gültige Sessions gezählt.
- Regressionstest ergänzt: `tests/stats-calendar-date-validation.test.js`.
- App-Version, sichtbare Versionsanzeige und Service-Worker-Cache auf v0.99.22 angehoben.
- README-Changelog ergänzt.
- Alle geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und inhaltlich verifiziert.

## Supabase read-only Prüfung – 2027-01-02

- Projektstatus: `ACTIVE_HEALTHY`, Region `eu-west-1`.
- Sechs Tabellen in `public` gefunden; alle sechs haben RLS aktiviert. Die sechs vorhandenen Policies beschränken den Zugriff auf `auth.uid()` des jeweiligen Benutzers; Ledger-Tabellen sind nur lesbar.
- Security-Hinweis: Supabase meldet `auth_leaked_password_protection` als Warnung, weil der Schutz gegen kompromittierte Passwörter deaktiviert ist. Nicht geändert; muss in Auth-Einstellungen bewusst aktiviert werden.
- Sieben Indizes werden derzeit als ungenutzt gemeldet. Keine Indizes entfernt, da geringe Nutzung/Projektalter nicht automatisch bedeutet, dass sie entbehrlich sind.
- Keine Datenbank-, Auth-, Secret-, Function- oder Deployment-Änderung vorgenommen.

## Bekannte offene Arbeiten

### Direkt als Nächstes

1. CI-Lauf für v0.99.28 abrufen und vollständige Testergebnisse sowie App-Dateiprüfung dokumentieren.
2. Falls der Lauf fehlschlägt, Ursache aus den Job-Logs ermitteln und nur auf dem Arbeitszweig korrigieren.
3. Den offenen Draft-PR #1 und seine umfangreichen Änderungen weiter prüfen. `main` bleibt unangetastet.

### Online-Spielkatalog (IGDB)

- Der Browser-Client ruft den Edge-Function-Endpunkt `game-catalog` bereits auf.
- Die Funktion ist laut `supabase/functions/game-catalog/README.md` vorbereitet, aber nicht deployed.
- Vor öffentlicher Nutzung fehlen insbesondere ein verlässliches verteiltes Benutzer-Rate-Limit und ein verteilter Cache.
- Vor einer Bereitstellung müssen die aktuellen IGDB/Twitch-Bedingungen und Attribution geprüft sowie die benötigten Secrets im Supabase Secret Manager konfiguriert werden.
- Keine Secrets in Git eintragen.

### Cloud-Spielstände und Kontodaten

- Die bestehende Cloud-Vorschau und stabile Cloud-Spiel-ID-Zuordnung arbeiten lokal; die Vorschau lädt keine Daten hoch.
- Als späterer Ausbau vorgemerkt: sichere Supabase-Datenbank mit benutzerspezifischen Spielständen und Row Level Security (RLS).
- Vor jeder Änderung am gehosteten Supabase-Projekt erst den konkreten Plan erklären und ausdrückliche Zustimmung des Projektinhabers abwarten.
- Hinweis: Ein älterer Abschnitt im README behauptet, Datenbank und RLS seien bereits eingerichtet. Das widerspricht dem später festgehaltenen Plan; den tatsächlichen Supabase-Stand vor jeder Änderung erst read-only verifizieren.
- Keine Tabellen, Policies, Migrationen oder produktiven Daten ohne diese Freigabe verändern.

### Gaming Assistant

- Der lokale Vorschau-Assistent kann Bibliothek, Rang und jüngste Aktivitäten zusammenfassen.
- Supabase read-only geprüft: `gamer-assistant` ist aktiv (Version 1, `verify_jwt=true`); `game-catalog` ist nicht deployed.
- Der aktive Assistant-Endpunkt ist im Repository bislang nicht als Function-Quelldatei versioniert. Die aktuell deployed Version muss vor Änderungen als Quelle gesichert und mit dem lokalen Client-Vertrag abgeglichen werden.
- Die deployed Funktion prüft User-JWT und Origin und verwendet serverseitig `OPENAI_API_KEY`; keine privilegierte Service-Role-Key-Verwendung festgestellt.
- Lokaler Kandidat ergänzt: gestreamte 12-KiB-Request-Begrenzung, strikte sichere Integer-Prüfung statt `Number(...)`-Koercion, Ausschluss von Array-Objekten aus Kontextdaten und echte Zeilenumbrüche beim Zusammenführen der Antwort. Neue Regressionstests decken diese Verträge ab. Die Änderungen sind noch nicht deployed.
- Vor einem Deployment: OpenAI-Modellname/Verfügbarkeit prüfen, verteiltes Per-User-Rate-Limit festlegen und die Kandidatenänderungen reviewen. Änderungen am aktiven Backend nur nach ausdrücklicher Freigabe.


## Verbindliche Arbeitsweise

- In größeren, zusammenhängenden Entwicklungsblöcken arbeiten.
- Nicht nach jedem kleinen Schritt Tests starten; Prüfungen gebündelt an sinnvollen Zwischenständen und am Ende eines größeren Blocks durchführen.
- Keine bereits vorhandenen Funktionen doppelt implementieren.
- Vor jeder Änderung den aktuellen Stand des betroffenen Zweigs lesen.
- Änderungen nur auf `hardening/cloud-id-type-validation`, solange nichts anderes ausdrücklich vereinbart ist.
- `main` nicht verändern; kein Merge und kein Deployment ohne ausdrückliche Freigabe.
- Testergebnisse, Commits und Dateistände nur als bestätigt eintragen, wenn sie tatsächlich überprüft wurden.
- Nach jedem größeren Arbeitsblock diesen Status aktualisieren.

