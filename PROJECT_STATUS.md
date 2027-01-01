# Gamer Place – Projektstand

Stand: 2027-01-01

## Aktueller Git-Stand

- Repository: `xXxStronicxXx/gamer-place-preview`
- Arbeitszweig: `hardening/cloud-id-type-validation`
- Pull Request: [#1 – Hardening cloud game ID mapping](https://github.com/xXxStronicxXx/gamer-place-preview/pull/1)
- PR-Status: offen, Draft
- `main`: nicht verändert
- Merge und Deployment: nicht ausgeführt und weiterhin nicht freigegeben
- Aktueller Entwicklungsstand auf dem Arbeitszweig: v0.99.22
- Letzter bearbeiteter Commit: `c30f04d8078a65436cf6473c1b2387f254bcdd6b`

## Letzter bestätigter Qualitätsstand

- v0.99.21: 376 Tests bestanden, 0 Fehler.
- v0.99.22: GitHub-Push-Workflow Nr. 1023 (Run-ID `53088556453`) war beim letzten Abruf noch ausstehend.
- Für v0.99.22 darf daher noch keine bestandene Testzahl behauptet werden.
- Nach dem Workflow-Ergebnis die vollständigen Testergebnisse und die App-Dateiprüfung dokumentieren.

## Zuletzt umgesetzt: v0.99.22

- Strenge Kalenderdatenprüfung aus der Gaming-History als gemeinsame Funktion exportiert.
- Gaming-Statistiken und Spielsession-Listen verwenden dieselbe Prüfung.
- Unmögliche ISO-Kalenderdaten wie der 31. Februar werden auch bei direkter Statistik-Auswertung nicht als gültige Sessions gezählt.
- Regressionstest ergänzt: `tests/stats-calendar-date-validation.test.js`.
- App-Version, sichtbare Versionsanzeige und Service-Worker-Cache auf v0.99.22 angehoben.
- README-Changelog ergänzt.
- Alle geänderten Dateien wurden nach dem Schreiben erneut von GitHub gelesen und inhaltlich verifiziert.

## Bekannte offene Arbeiten

### Direkt als Nächstes

1. GitHub-Actions-Run 1023 für v0.99.22 erneut abrufen und das Ergebnis festhalten.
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
- Keine Tabellen, Policies, Migrationen oder produktiven Daten ohne diese Freigabe verändern.

### Gaming Assistant

- Der lokale Vorschau-Assistent kann Bibliothek, Rang und jüngste Aktivitäten zusammenfassen.
- Freie KI-Antworten benötigen die geschützte Backend-Verbindung; der Client enthält bereits einen Aufruf an `gamer-assistant`.
- Vor Ausbau den tatsächlichen Deployment- und Sicherheitsstatus des Backends prüfen; keine Annahmen über aktive Konfiguration oder Modellanbieter treffen.

## Verbindliche Arbeitsweise

- In größeren, zusammenhängenden Entwicklungsblöcken arbeiten.
- Nicht nach jedem kleinen Schritt Tests starten; Prüfungen gebündelt an sinnvollen Zwischenständen und am Ende eines größeren Blocks durchführen.
- Keine bereits vorhandenen Funktionen doppelt implementieren.
- Vor jeder Änderung den aktuellen Stand des betroffenen Zweigs lesen.
- Änderungen nur auf `hardening/cloud-id-type-validation`, solange nichts anderes ausdrücklich vereinbart ist.
- `main` nicht verändern; kein Merge und kein Deployment ohne ausdrückliche Freigabe.
- Testergebnisse, Commits und Dateistände nur als bestätigt eintragen, wenn sie tatsächlich überprüft wurden.
- Nach jedem größeren Arbeitsblock diesen Status aktualisieren.

