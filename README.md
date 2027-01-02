## Gamer Place v0.99.30 – Präzise Karten-Pins in Smart Sync

- Pin-Koordinaten beziehen sich jetzt auf den tatsächlich sichtbaren Bildbereich statt auf den gesamten Bildrahmen.
- Letterbox-Ränder bei `object-fit: contain` werden erkannt; dort gesetzte Pins werden abgewiesen.
- Die Pin-Ebene wird an den sichtbaren Kartenbereich angepasst und nach Bildladung sowie Größenänderung aktualisiert.
- Temporäre Kartenbild-URLs werden beim Verlassen der Seite freigegeben.
- Regressionstests decken Letterbox-Ränder, Bildgrenzen und normalisierte Koordinaten ab.
- App-Version und Offline-Cache wurden auf 0.99.30 aktualisiert.

## Gamer Place v0.99.29 – Smart-Sync-OCR absichern

- OCR startet nur mit einem vollständig geladenen, sichtbaren Kartenbild.
- Wenn während der Erkennung das Kartenbild gewechselt wird, werden veraltete OCR-Ergebnisse verworfen.
- Erkannter Text wird auf 10.000 Zeichen begrenzt; neue Regressionstests prüfen Textgrenze, Bildquelle und Bildbereitschaft.
- App-Version und Offline-Cache wurden auf 0.99.29 aktualisiert.

## Gamer Place v0.99.28 – Assistant-Regressionskorrektur

- History-Testdaten verwenden gültige Zeitstempel und entsprechen damit der strengen Assistant-Kontextvalidierung.
- Assistant-Antworten werden nach dem Entfernen äußerer Leerzeichen auf maximal 4.000 Zeichen begrenzt; gültiger Inhalt wird nicht durch führende Leerzeichen verkürzt.
- Regressionstests decken gültige History-Ereignisse und die Antwortbegrenzung ab.

## Gamer Place v0.99.27 – Backup-Text nach UTF-8-Bytes begrenzen

- Die Backup-Textprüfung berücksichtigt jetzt die tatsächliche UTF-8-Byte-Größe statt nur die JavaScript-Zeichenlänge.
- Die Prüfung bricht bereits beim Überschreiten des Limits ab und erzeugt keine zusätzliche große Byte-Kopie.
- Regressionstest ergänzt, der mehrbyteige Zeichen über dem Dateigrößenlimit abweist.

## Gamer Place v0.99.26 – Assistant-Antworten begrenzen

- Antworten des Gaming Assistant werden nur akzeptiert, wenn die Rohantwort maximal 12.000 Zeichen umfasst.
- Angezeigte Antworten werden vor dem Trimmen auf maximal 4.000 Zeichen begrenzt.
- Regressionstests prüfen die Ablehnung übergroßer Antworten und die Begrenzung akzeptierter Antworttexte.

## Gamer Place v0.99.25 – Begrenzte Assistant-Anfragen

- Rohtexte für Gaming-Assistant-Anfragen werden vor Trim- und Übergabe auf maximal 2.000 Zeichen begrenzt.
- Akzeptierte Prompts werden weiterhin auf 500 Zeichen begrenzt.
- Regressionstests prüfen, dass übergroße Anfragen vor dem Session-Aufruf abgewiesen werden und gültige Prompts korrekt begrenzt beim Endpoint ankommen.

## Gamer Place v0.99.24 – Verlässlicher Kontext für den Gaming Assistant

- Der Assistant-Kontext sortiert die letzten Aktivitäten selbst nach Zeitstempel und übermittelt höchstens die fünf neuesten gültigen Einträge.
- Unmögliche Kalenderdaten werden nicht mehr in den Assistant-Kontext übernommen.
- Die gemeinsame strenge History-Datumsprüfung wird wiederverwendet; gültige Einträge bleiben unverändert.

## Gamer Place v0.99.23 – Kalenderdaten auch in der Cloud-Vorschau absichern

- Die Cloud-Vorschau verwendet für Gaming-History-Einträge jetzt dieselbe strenge ISO-Kalenderdatenprüfung wie History und Statistiken.
- Unmögliche Datumswerte wie der 31. Februar werden ausgelassen statt auf einen anderen Tag verschoben.
- Gültige Schaltjahrestage bleiben erlaubt; numerische Unix-Zeitstempel bleiben kompatibel.
- Regressionstest deckt ungültige und gültige Schaltjahresdaten ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.23 aktualisiert.

## Gamer Place v0.99.22 – Strenge Kalenderdaten auch in Statistiken

- Gaming-Statistiken und Spielsession-Listen verwenden jetzt dieselbe strenge Kalenderdatenprüfung wie die Gaming-History.
- Unmögliche Datumswerte wie der 31. Februar werden auch bei direkter Auswertung roher Session-Daten nicht mehr gezählt.
- Gültige Zeitstempel bleiben unverändert; ein Regressionstest deckt die Statistik- und Session-Auswertung ab.

## Gamer Place v0.99.21 – Strengere Datumsprüfung in der Gaming-History

- Gaming-History-Ereignisse weisen unmögliche ISO-Kalenderdaten jetzt zurück, statt sie stillschweigend auf einen anderen Tag zu verschieben.
- Dieselbe Prüfung gilt beim Filtern gespeicherter Ereignisse und beim Ändern eines Ereigniszeitpunkts.
- Gültige Schaltjahrestage bleiben akzeptiert; Regressionstests decken ungültige Monats- und Tageswerte ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.21 aktualisiert.

## Gamer Place v0.99.21 – Längste Gaming-Serie anzeigen

- Zusätzlich zur aktuellen Serie wird jetzt auch die längste zusammenhängende Spielserie aus dem gesamten gültigen Session-Verlauf berechnet.
- Historische Serien bleiben sichtbar, auch wenn sie nicht mehr aktuell sind.
- Die Statistik-Karte zeigt aktuelle und längste Serie gemeinsam.
- Regressionstests prüfen historische Serien mit Unterbrechungen sowie die Anzeige im UI.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.21 aktualisiert.

## Gamer Place v0.99.19 – Gaming-Serien ohne Sieben-Tage-Grenze

- Die aktuelle Spielserie wird jetzt aus allen gültigen Spieltagen berechnet und nicht mehr auf die sieben Tage der Aktivitätsgrafik begrenzt.
- Wenn heute noch keine Session erfasst wurde, beginnt die Serie rückwirkend bei gestern.
- Ein spielfreier Tag beendet die Serie zuverlässig; zukünftige Zeitstempel verlängern sie nicht.
- Regressionstests decken Serien über zwölf Tage, den Rückgriff auf gestern und Unterbrechungen ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.19 aktualisiert.

## Gamer Place v0.99.18 – Gaming-History-Filter strenger validieren

- Der History-Filter akzeptiert Details nur noch als begrenzten Text.
- IDs und Deduplizierungsschlüssel müssen gültige, nicht aufgepolsterte Textwerte sein.
- Spielsessions benötigen eine ganzzahlige Dauer von 1 bis 1.440 Minuten; andere Ereignistypen dürfen keine Sitzungsdauer mitbringen.
- Neue Regressionstests decken beschädigte Filterdaten und gültige Sitzungs-/Notizereignisse ab.

## Gamer Place v0.99.17 – Doppelte Spielsessions zuverlässig herausfiltern

- Wiederholte Spielsession-IDs werden in den Gaming-Statistiken nur einmal gezählt.
- Sitzungsdauer, meistgespielte Spiele und die 7-Tage-Aktivität bleiben dadurch konsistent.
- Die Game-Hub-Sitzungsliste entfernt doppelte IDs nach Sortierung und behält jeweils den neuesten gültigen Eintrag.
- Regressionstests decken doppelte IDs in Gesamtstatistik, Rangliste, Wochenübersicht und Game-Hub-Liste ab.

## Gamer Place v0.99.16 – Lokale Einstellungen und Feedback absichern

- Gespeicherte Einstellungen werden auf bekannte Themes und echte Boolean-Werte begrenzt; beschädigte Werte fallen auf sichere Standardwerte zurück.
- Feedback-Einträge werden vor Anzeige und Sortierung auf gültige IDs, Titel, Beschreibungen und Zeitstempel geprüft.
- Doppelte IDs und übergroße Feedback-Sammlungen werden begrenzt; nur die jüngsten maximal 1.000 Einträge werden geprüft.
- Die Normalisierung überschreibt gespeicherte Rohdaten nicht und ist mit Regressionstests abgesichert.
- Backup-Import akzeptiert jetzt sowohl das aktuelle Feedback-Format der App als auch ältere `message`-Einträge; beide Formate werden streng auf Typen und Feldlängen geprüft.

## Gamer Place v0.99.15 – Gespeicherten Rang- und XP-Stand normalisieren

- Der lokal gespeicherte Rang wird vor der Anzeige durch dieselbe zentrale Normalisierung geführt wie XP-Vergaben und Prestige-Aktionen.
- Ungültige XP-/Prestige-Werte, doppelte oder beschädigte Award-Schlüssel werden sicher aufbereitet; die Zahl der geprüften Schlüssel bleibt begrenzt.
- Die Rohdaten im lokalen Speicher werden dabei nicht überschrieben.
- Regressionstests decken beschädigte Werte, doppelte Schlüssel und übergroße Award-Listen ab.

## Gamer Place v0.99.14 – Gaming-History vor Anzeige validieren

- Gespeicherte History-Ereignisse werden vor der Anzeige geprüft; ungültige Datensätze, doppelte IDs und doppelte Dedupe-Schlüssel werden ausgelassen.
- Ereignistyp, Quelle, Zeitstempel, Titel und optionale Details werden mit den bestehenden History-Regeln validiert.
- Die Normalisierung erfolgt nur im Speicher; der ursprüngliche Backup-Inhalt wird nicht überschrieben.
- Neue Regressionstests decken beschädigte und übergroße History-Daten ab.

## Gamer Place v0.99.13 – Validierung gespeicherter Spiele

- Die lokale Spielebibliothek wird jetzt vor dem Rendern normalisiert: ungültige Datensätze, doppelte IDs und überlange Felder werden sicher ausgefiltert.
- Status, Notizen sowie Ziele und Erfolge erhalten begrenzte, kompatible Standardwerte; gültige zusätzliche Spieldaten bleiben erhalten.
- Die Normalisierung verändert oder löscht den gespeicherten Roh-Backup-Inhalt nicht und ist mit Regressionstests abgesichert.

## Gamer Place v0.99.12 – Katalog-, Bibliotheks- und Profilstabilität

- Die Online-Spielesuche verwendet jetzt einen begrenzten LRU-Zwischenspeicher mit maximal 50 Suchanfragen pro Sitzung.
- Externe Spielnamen und Beschreibungen werden vor der Normalisierung begrenzt; doppelte Katalogeinträge werden mit begrenzten Vergleichsschlüsseln erkannt.
- Bibliothekssuche lehnt überlange Suchanfragen ab, bevor sie gespeicherte Spiele kopiert oder durchsucht.
- Spielziele, Erfolge und Bibliotheksmutationen brechen bei übergroßen Sammlungen frühzeitig ab; Sortierung und Duplikatprüfung vergleichen nur begrenzte Textwerte.
- Gespeicherte Spielerprofile werden vor der Darstellung validiert und normalisiert; beschädigte Profile führen nicht mehr zu fehlerhaften UI-Zugriffen.
- Regressionstests decken Cache-Limits, überlange Eingaben, übergroße Sammlungen und beschädigte Profilwerte ab.

## Gamer Place v0.99.11 – Backup-Importgrenze

- Der Backup-Import akzeptiert jetzt Dateien bis 60 MiB statt der bisherigen 5 MiB. Damit können größere lokale Exporte mit mehreren Datenbereichen wiederhergestellt werden.
- Dateigröße wird vor dem Lesen als positive sichere Ganzzahl geprüft; der gelesene Text wird vor JSON.parse zusätzlich auf Typ und Größe begrenzt.
- Regressionstests decken ungültige, zu große und gültige Grenzwerte ab.
- App-Version und Offline-Cache wurden auf 0.99.11 angehoben.

## Gamer Place v0.99.10 – Assistant-, Auth- und Smart-Sync-Validierung

- Der echte Assistant-Endpunkt akzeptiert nur Textnachrichten; fremde Objekte werden nicht automatisch in Text umgewandelt.
- Vor der Übertragung wird der Assistant-Kontext im Client minimiert und begrenzt; private Zusatzfelder werden nicht gesendet.
- E-Mail-Adressen werden strikt als Text geprüft; HTTP 429 wird als Rate-Limit erkannt.
- Smart Sync übernimmt Erkennungsnamen und Zusammenfassungen nur als echte Textwerte und Confidence nur als echte Zahl.
- Wiederhergestellte Erkennungsdaten werden ohne implizite Typumwandlung bereinigt; fehlerhafte Dateiobjekte und Dateinamen werden abgewiesen.
- Regressionstests decken Datenminimierung, Eingabevalidierung und manipulierte Scan-Metadaten ab.
- Cloud-Sync-Vorschauen akzeptieren lokale Spiel-IDs und Cloud-UUIDs nur als sichere Textwerte; implizite Objekt-Konvertierung und geerbte Mapping-Einträge werden abgewiesen.
- Cloud-UUID-Duplikate werden unabhängig von Groß-/Kleinschreibung erkannt; Backup-Prüfung und Vorschau verwenden dieselben strengen Regeln.
- Neue Regressionstests prüfen manipulierte IDs, geerbte Zuordnungen, doppelte UUIDs und ungültige Backup-Mappings.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.10 angehoben.

- Der Assistant-Endpunkt akzeptiert nur Textnachrichten; fremde Objekte werden nicht mehr automatisch in Text umgewandelt.
- Vor der Übertragung wird der Assistant-Kontext im Client zusätzlich minimiert und begrenzt: Nur ausgewählte Profil-, Spiel-, Rang- und Verlaufsfelder werden gesendet.
- E-Mail-Adressen werden strikt als Text geprüft und nicht über implizite Objekt-Konvertierung akzeptiert.
- HTTP 429 wird als Rate-Limit erkannt und in der Oberfläche mit einer passenden Meldung dargestellt.
- Regressionstests prüfen die Datenminimierung, die Größenbegrenzung und ungültige Eingaben.

## Gamer Place v0.99.9 – Speicher- und Assistant-Validierung

- Der lokale Speicher akzeptiert nur gültige, begrenzte Schlüssel; fehlerhafte Schlüssel werden ohne Zugriff auf den Gerätespeicher abgewiesen.
- Textwerte werden nicht mehr automatisch in Strings umgewandelt. Unerwartete Objekte werden nicht versehentlich als Text gespeichert.
- JSON-Speicherung meldet keinen Erfolg mehr, wenn ein Wert nicht serialisierbar ist (z. B. `undefined`, Funktionen oder zirkuläre Objekte).
- Der lokale Assistant begrenzt und bereinigt seinen Kontext, ignoriert fehlerhafte Datensätze und übernimmt nur ausgewählte Profil-, Spiel-, Rang- und Verlaufsfelder.
- Neue Regressionstests decken ungültige Speicher-Schlüssel, nicht serialisierbare Werte und beschädigte Assistant-Eingaben ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.9 angehoben.

## Gamer Place v0.99.8 – Bibliotheks- und Erfolgsvalidierung

- Spielziele und Erfolgsnamen akzeptieren nur Textwerte; fehlerhafte Objekte werden abgewiesen.
- Gamerscore wird nur als echte Ganzzahl von 0 bis 1.000 akzeptiert.
- Die Fortschrittsanzeige addiert keine manipulierten oder ungültigen Gamerscore-Werte.
- Ziel- und Erfolgsstatus ändern sich nur mit echten Boolean-Werten.
- Die Oberfläche wandelt das Zahlenfeld vor der Validierung ausdrücklich in eine Zahl um.
- Regressionstests decken ungültige Eingaben und Statuswerte ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.8 angehoben.

## Gamer Place v0.99.7 – Statistikdaten abgesichert

- Die Spielzeit-Auswertung akzeptiert nur echte Text-Zeitstempel und passende Spiel-IDs.
- Die Sitzungsübersicht blendet fehlerhafte IDs, Titel, Details und Zeitstempel aus.
- Gamerscore wird nur aus ganzzahligen Werten zwischen 0 und 1.000 addiert; Zeichenketten, Dezimalwerte und Ausreißer verfälschen die Summen nicht.
- Neue Regressionstests prüfen manipulierte Sitzungsdaten und ungültige Gamerscore-Werte.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.7 angehoben.

## Gamer Place v0.99.6 – Gaming-History-Validierung

- History-Einträge prüfen jetzt Eingabetypen strikt statt fremde Werte stillschweigend in Text umzuwandeln.
- Spiel-IDs, Quelle, Zeitstempel und Details werden typgeprüft; leere Spiel-IDs sind ungültig.
- Spielzeit-Einträge benötigen eine gültige Dauer; andere Ereignistypen dürfen keine Dauer mitbringen.
- Filter und Zeitstempel-Updates behandeln fehlerhafte Eingaben sicher.
- Neue Regressionstests decken ungültige Objekte, falsche Typen und widersprüchliche Sitzungsdaten ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.6 angehoben.

## Gamer Place v0.99.5 – Statistik- und Plattformvalidierung

- Die Statistik-Auswertung akzeptiert nur bekannte Plattformkennungen.
- Unbekannte oder manipulierte Plattformwerte werden unter „Andere“ zusammengefasst.
- Die interne Plattformzählung verwendet ein prototypfreies Objekt; Namen wie `__proto__`, `constructor` oder `toString` können die Zählung nicht mehr verfälschen.
- Ein Regressionstest prüft manipulierte Plattformwerte und die vollständige Summe der Plattformzahlen.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.5 angehoben.

## Gamer Place v0.99.4 – Rangsystem-Validierung

- Rangdaten normalisieren jetzt auch fehlerhafte Eingaben wie `null`, Arrays und primitive Werte sicher.
- XP-Vergabeschlüssel werden getrimmt, leere Werte abgewiesen und doppelte Schlüssel beim Wiederherstellen bereinigt.
- XP-Vergaben mit abweichenden Leerzeichen können denselben Ereignisschlüssel nicht mehr umgehen.
- Neue Regressionstests decken fehlerhafte Zustände, leere Schlüssel und Duplikate ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.4 angehoben.

## Gamer Place v0.99.3 – Smart-Sync-Dateiprüfung

- Smart Sync verwendet jetzt eine gemeinsame Dateiprüfung für unterstützte Bild- und Videoformate sowie die maximale Dateigröße von 20 MB.
- Die Kartenansicht übernimmt nur JPEG-, PNG- und WebP-Bilder; SVG/GIF und übergroße Bilder werden nicht mehr als Karten-Screenshot geladen.
- Die Scan-Metadaten-Normalisierung verwirft Arrays, wenn ein echtes Erkennungsobjekt erwartet wird.
- Neue Tests sichern Dateiformate, Größenlimits, Ablehnungsgründe und fehlerhafte Erkennungsdaten ab.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.3 angehoben.

## Gamer Place v0.99.2 – Cloud-ID- und Backup-Sicherheit

- Stabile Cloud-Spiel-IDs prüfen jetzt die lokale ID auf Leerzeichen, maximale Länge und reservierte Objektschlüssel.
- Die Zuordnung ist auf maximal 2.000 Spiele begrenzt; fehlerhafte oder doppelte UUIDs werden weiterhin abgewiesen.
- Backup-Import weist jetzt auch gefährliche bzw. reservierte Schlüssel in Cloud-ID-Zuordnungen zurück.
- Neue Tests decken Prototyp-Schlüssel, ungültige lokale IDs, doppelte UUIDs und die Obergrenze ab.
- Die App-Shell-Version wurde angehoben, damit Browser die aktualisierten Module aus dem neuen Offline-Cache laden.

## Gamer Place v0.99.1 – Authentifizierungs- und Cloud-Validierung

- Anmeldung und Registrierung verlangen jetzt ausdrücklich ein gültiges Passwort; leere oder fehlende Passwortfelder werden vor dem Aufruf des Auth-Anbieters abgewiesen.
- Die Passwort-Reset-Prüfung bleibt davon getrennt und verlangt weiterhin nur eine gültige E-Mail-Adresse.
- Neue Regressionstests stellen sicher, dass fehlerhafte Login-/Registrierungsdaten keine Auth-Anfragen auslösen.
- Cloud-Sync-Vorschau und lokale Cloud-Vorbereitung behandeln jetzt auch `null`, Arrays und andere nicht unterstützte Eingaben sicher, ohne auf Eigenschaften eines ungültigen Werts zuzugreifen.
- Ergänzende Tests decken diese ungültigen Cloud-Eingaben ab. Es wird weiterhin nichts hochgeladen oder überschrieben.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden auf 0.99.1 angehoben, damit Browser die aktualisierten Module aus dem neuen App-Shell-Cache laden.

## Gamer Place v0.99.0 – Qualitätskorrektur

- Datumsfilter der Gaming-History berücksichtigen jetzt echte lokale Kalendertage statt pauschaler 24-Stunden-Fenster. Dadurch bleiben Aktivitäten an Sommerzeit-Umstellungstagen vollständig sichtbar.
- Regressionstests decken 23-Stunden- und 25-Stunden-Tage sowie ungültige Kalenderdaten ab.
- Die lokale Cover-Prüfung akzeptiert nur nichtleere, kanonisch codierte Base64-Bilddaten für JPG, PNG und WebP.
- Leere oder fehlerhaft codierte Bilddaten werden vor dem Speichern abgewiesen.
- Die maximale Größe ist jetzt konsistent auf 350 KiB begrenzt.
- Neue automatisierte Tests decken gültige Formate, fehlerhafte Payloads und die Größenbegrenzung ab.
- Die neu ergänzten Sport- und Indie-Grafiken sind jetzt auch im Offline-App-Shell-Cache enthalten; ein Regressionstest schützt diese Zuordnung.

## Gamer Place v0.99.0

- Gaming-History lässt sich jetzt zusätzlich nach einem einzelnen Spiel filtern.
- Die Spieleauswahl wird direkt aus deiner eigenen Bibliothek aufgebaut; Spiele ohne Einträge bleiben auswählbar.
- Ein Zurücksetzen-Knopf entfernt alle aktiven Chronikfilter mit einem Schritt.
- Die Cover-Zuordnung unterstützt zusätzliche Spielgenres mit eigens erstellten, franchise-neutralen Gamer-Place-Grafiken.
- Sport- und Indie-Spiele erhalten passende Originalmotive; offizielle Publisher-Cover werden weiterhin nicht ohne konkrete Freigabe eingebunden.
- Tests prüfen die Genre-Zuordnung und die neuen SVG-Dateien.
- Datums-, Aktivitäts-, Quellen- und Textfilter bleiben kombinierbar.

## Gamer Place v0.98.0

- Gaming-History kann jetzt nach einem Datumszeitraum gefiltert werden.
- Start- und Enddatum lassen sich unabhängig oder gemeinsam verwenden; beide Kalendertage sind vollständig eingeschlossen.
- Der Zähler zeigt gefilterte Aktivitäten im Verhältnis zur gesamten Chronik.
- Datumsfilter funktionieren zusammen mit Aktivitätstyp, Quelle und Textsuche.

## Gamer Place v0.97.0

- Spielzeit-Sitzungen lassen sich jetzt auch zeitlich korrigieren: Datum und Uhrzeit können gemeinsam mit der Dauer angepasst werden.
- Nach einer Änderung wird die Gaming-History automatisch chronologisch neu sortiert.
- Die Gesamtspielzeit wird weiterhin nur um die Differenz der Sitzungsdauer angepasst; eine reine Datumsänderung verändert keine Minuten.
- Eingaben werden geprüft und die bestehende Speicher-Rückfalllogik bleibt erhalten.

## Gamer Place v0.96.0

- Erfasste Spielzeit-Sitzungen lassen sich im Game Hub nachträglich korrigieren.
- Die Gesamtspielzeit wird automatisch um die Differenz angepasst; Statistiken und Chronik werden neu dargestellt.
- Dauer-Eingabe ist auf 1 bis 1.440 Minuten begrenzt und mobil sowie per Tastatur bedienbar.
- Bei einem Fehler beim Speichern der Gesamtspielzeit wird die vorherige Sitzung wiederhergestellt.

## Gamer Place v0.95.0

- Einzelne Spielzeit-Sitzungen lassen sich im Game Hub nach Sicherheitsabfrage entfernen.
- Die Gesamtspielzeit wird um die Sitzungsdauer reduziert; Gaming-Statistiken und Chronik werden aktualisiert.
- Bei einem Speicherfehler wird der Chronik-Eintrag wiederhergestellt, damit die Sitzung nicht stillschweigend verloren geht.

## Gamer Place v0.94.0

- Spielziele können jetzt einzeln und nach Sicherheitsabfrage entfernt werden.
- Das Entfernen speichert den aktualisierten Spielstand direkt und aktualisiert den Game Hub sowie die Bibliothek.
- Die Entfernen-Aktion ist per Tastatur erreichbar und verwendet die vorhandene Gestaltung der Erfolgsverwaltung.

## Gamer Place v0.93.0

- Spielziele lassen sich im Game Hub nach allen, offenen und erledigten Zielen filtern.
- Erfolge lassen sich nach allen, gesperrten und freigeschalteten Einträgen filtern.
- Fortschrittswerte bleiben auf Basis aller Einträge korrekt; leere Filter zeigen einen verständlichen Hinweis.
- Filter sind mobil bedienbar und werden beim Öffnen eines Game Hubs zurückgesetzt.

## Gamer Place v0.92.0

- Spielziele und Erfolge zeigen im Game-Hub-Überblick jeweils ihren eigenen Live-Prozentfortschritt.
- Beide Fortschrittsanzeigen aktualisieren sich beim Abhaken bzw. Freischalten und enthalten Screenreader-Beschreibungen.
- Mobile Darstellung und Offline-Cache wurden aktualisiert.

## Gamer Place v0.90.0

- Game Hub zeigt jetzt einen kombinierten Gesamtfortschritt aus erledigten Spielzielen und freigeschalteten Erfolgen.
- Prozentwert und Fortschrittsbalken aktualisieren sich direkt beim Abhaken oder Freischalten; ohne erfasste Einträge wird kein künstlicher Wert angezeigt.
- Mobile Darstellung, barrierefreie Fortschrittsbeschreibung und Offline-Cache wurden aktualisiert.

## Gamer Place v0.89.0

- Game-Hub-Navigation wertet jetzt den gemeinsamen Sichtbarkeitsstand aller Bereiche aus, statt nur die zuletzt gemeldeten Elemente zu vergleichen.
- Bei gleicher Sichtbarkeit entscheidet zusätzlich die Position im Dialog; angeklickte Bereiche werden sofort aktiv markiert.
- App-Version, sichtbare Versionsanzeige und Offline-Cache wurden gemeinsam aktualisiert.

# Gamer Place

## Version 0.91.0

- Gesamtfortschritt im Game Hub: Die Progressbar trägt jetzt selbst die ARIA-Werte für Screenreader.
- Der sichtbare Füllbalken ist vom semantischen Fortschrittselement getrennt.
- App-Version und Offline-Cache auf 0.91.0 aktualisiert.


## Gamer Place v0.88.0

- Die Game-Hub-Navigation markiert beim Scrollen automatisch den gerade sichtbaren Bereich.
- Aktive Navigation ist visuell hervorgehoben und für Screenreader mit aria-current ausgezeichnet.
- Die Bereichsmarkierung berücksichtigt den scrollbaren Game-Hub-Dialog und bleibt mobil bedienbar.

## Gamer Place v0.87.0

- Individueller Game Hub erhält einen großen, dynamischen Cover-Kopfbereich.
- Eigene Spiele-Cover werden auch im geöffneten Game Hub als Hintergrund angezeigt.
- Spielname, Plattform und Status erscheinen direkt im Kopfbereich.
- Statusdarstellung passt sich an den gespeicherten Spielfortschritt an und bleibt mobil nutzbar.

## Gamer Place v0.86.0

- Spiele-Kacheln zeigen den Spielstatus zusätzlich direkt auf dem Cover.
- Statusdarstellung in der Bibliothek farblich nach Offen, In Arbeit und Abgeschlossen differenziert.
- Bereits erfasste Spielzeit erscheint als kompakte Kennzahl in der jeweiligen Spiele-Kachel.
- Eigene Cover sowie bestehende Spielziele- und Erfolgsanzeigen bleiben erhalten.

## Gamer Place v0.85.1

- Game Hub mit kompakter Live-Übersicht für Status, Spielzeit, Ziele und Erfolge ergänzt.
- Schnellnavigation springt direkt zu Zielen, Erfolgen, Spielzeit und Notizen.
- Übersichtswerte werden aus den vorhandenen Spieleinträgen aktualisiert.

## Gamer Place v0.85.0

- Spiele-Bibliothek um eine kompakte Statusübersicht erweitert: Gesamtzahl, In Arbeit, Abgeschlossen und Offen.
- Status-Kacheln dienen zugleich als Schnellfilter und bleiben mit dem bestehenden Filterfeld synchron.
- Zähler werden direkt aus den vorhandenen lokalen Spieleinträgen berechnet; es werden keine Demo-Werte ergänzt.

## Gamer Place v0.84.1

- Mobile Kopfzeile zeigt jetzt direkt den gespeicherten Spielernamen und das Profilbild.
- Bibliotheks-Zusammenfassung kompakter gestaltet und optisch an die Xbox-App angenähert.

## Gamer Place v0.84.0

- Mobile Startseite an die Xbox-App angelehnt: kompakter Kopfbereich mit Suche, reduzierte Startansicht und horizontale Game-Kacheln.
- Hero-Fläche entfernt, Navigation und Inhaltsflächen auf dem Smartphone vereinfacht.

## Gamer Place v0.83.4

- Smart-Sync-Änderungen werden erst nach erfolgreichem lokalem Speichern übernommen.
- Bei Speicherfehlern bleibt die bisherige Liste erhalten; Entfernen und Leeren nutzen denselben sicheren Speicherschritt.

## Gamer Place v0.82.0

- Die Smart-Sync-Übersicht zeigt offene, zu prüfende und bestätigte Dateien getrennt an.
- Jede Datei erhält eine Statusbezeichnung statt eines pauschalen „vorgemerkt“.

## Gamer Place v0.81.0

- Smart-Sync-Backups behalten jetzt auch manuell bestätigte Einträge.
- Zugehörige Erkennungsmetadaten bleiben beim Wiederherstellen erhalten.
- Regressionstest deckt bestätigte Einträge und deren Zusammenfassung ab.

## Gamer Place v0.80.0

- Optionale Spiel-ID und Spielnamen an Karten-Pins werden jetzt auf Typ und Maximallänge geprüft.
- Zu lange oder falsch typisierte Pin-Zuordnungen werden beim Backup-Import abgewiesen.
- Regressionstests prüfen gültige und manipulierte optionale Pin-Daten.

## Gamer Place v0.75.0

- Backup-Import begrenzt jetzt auch die Gesamtmenge gespeicherter Karten-Pins und die Anzahl der Karten-Gruppen.
- Cloud-ID-Zuordnungen werden auf die maximale Spieleanzahl und sichere lokale ID-Längen begrenzt.
- Regressionstests prüfen die neuen Backup-Grenzen.

## Gamer Place v0.74.0

- Ungültige Zeitstempel werden bei Spielzeit-Sessions nicht mehr in Gesamtanzahl, Minuten oder Top-Spiele eingerechnet.
- Statistiken und Game-Hub-Sitzungsliste verwenden damit dieselbe Gültigkeitsregel.
- Regressionstests decken ungültige Session-Zeitstempel in der Statistik ab.

## Gamer Place v0.73.0

- Smart-Sync-Fingerprints werden beim Wiederherstellen einheitlich kleingeschrieben; doppelte Einträge, die sich nur durch Groß-/Kleinschreibung unterscheiden, werden zuverlässig erkannt.
- Backup-Grenztest für maximal 30 Smart-Sync-Dateien auf 31 unterschiedliche gültige Einträge präzisiert.
- Regressionstest ergänzt, der case-insensitive Fingerprint-Duplikate im Backup zurückweist.

## Gamer Place v0.72.0

- Wochenaktivität basiert jetzt auf sieben lokalen Kalendertagen statt auf einem rollierenden 168-Stunden-Fenster.
- Die Tagesgrenzen berücksichtigen lokale Mitternacht und bleiben dadurch auch bei Sommer- und Winterzeit korrekt.
- Ein zusätzlicher Regressionstest prüft den ersten Tag des Sieben-Tage-Zeitraums.

## Gamer Place v0.54.0

- Bildrechte-Dokumentation für offizielle Spielcover und Artworks ergänzt.
- IGDB-Partnerschaft, Attribution, Publisher-Rechte und sichere API-Zugangsdaten getrennt dokumentiert.
- Bildquellen-Bereich korrigiert und mit der tatsächlich vorhandenen Dokumentation verknüpft.
- Offizielle Spielbilder bleiben bis zur konkreten Rechtefreigabe bewusst deaktiviert.

## Gamer Place v0.50.0

- Vier originale Cover-Artworks für Tactical, Open World, Fantasy und Racing als skalierbare SVG-Assets ergänzt.
- Eigenständiges Gamer-Place-Emblem erstellt und in den Markenbereichen der Oberfläche integriert.
- Cover-Art-Stile für Spielkacheln vorbereitet; vorhandene Bibliotheks- und Upload-Funktionen bleiben unverändert.
- Neue Grafiken in den Offline-App-Shell-Cache aufgenommen und Versionsstände synchronisiert.

## Gamer Place v0.49.0

- Hero-Bereich mit stärkerer cineastischer Bildstaffelung, besserer Textlesbarkeit und abgestimmtem Xbox-Grün verfeinert.
- Spielkacheln erhalten klarere Statuskennzeichnung, stärkere Bildabdunklung und bessere Lesbarkeit der Titel.
- Dezente Hover-Rückmeldung für Desktop; reduzierte Bewegung bleibt berücksichtigt.
- Rechte Spielerleiste und XP-Anzeige visuell an das Dashboard angepasst.
- App-Version, sichtbare Build-Kennung und Service-Worker-Cache synchronisiert.

## Gamer Place v0.48.0

- Mobile Navigation auf vier gleich breite Tabs mit klarer Icon-/Text-Hierarchie verfeinert.
- Aktiver Tab stärker hervorgehoben; Fokuszustand und iPhone-Safe-Area berücksichtigt.
- Unterer Seitenabstand auf Mobilgeräten angepasst, damit Inhalte nicht von der Navigation verdeckt werden.
- Sichtbare Build-Kennung, App-Version und Service-Worker-Cache synchronisiert.

## Gamer Place v0.47.0

- Mobile Hauptnavigation auf vier Ziele reduziert und an die Referenz angepasst: Home, Spiele, Community und Profil.
- Profil öffnet weiterhin direkt den bestehenden Profil-Dialog; Erfolge bleiben über Spiele- und Desktop-Navigation erreichbar.
- Service-Worker-Cache und interne App-Version auf v0.47.0 angehoben.

## Gamer Place v0.46.0

- Dashboard-Komposition stärker an die bereitgestellte Xbox-Referenz angenähert: kompaktere linke Navigation, breiter Hero-Bereich, fünf kompakte Weiterspielen-Kacheln und rechte Informationsleiste.
- Desktop und iPhone erhalten eine gezieltere Startseiten-Hierarchie; bestehende Daten- und Funktionsbereiche bleiben in der App erhalten.


## Gamer Place v0.45.0

- Erste zusammenhängende visuelle Neuausrichtung in Richtung eines Xbox-inspirierten Gaming-Dashboards.
- Dunkle Konsolen-Optik mit Xbox-grünen Akzenten, überarbeiteter Navigation, Buttons, Karten, Spielbereichen und Fortschrittsanzeigen.
- Hero-Bereich nutzt das vorhandene Gamer-Place-Keyvisual; bestehende Funktionen und lokale Datenflüsse bleiben erhalten.
- Desktop- und iPhone-Layouts erhalten angepasste Abstände, Kontraste und Navigation.


## Gamer Place v0.44.0

- Jeder Game Hub zeigt jetzt die acht neuesten manuell erfassten Spielzeit-Sitzungen dieses Spiels.
- Sitzungen werden nach Zeitstempel sortiert; andere Spiele, Notizen und ungültige Zeitstempel bleiben außen vor.
- Neue Sitzungen erscheinen direkt nach dem Speichern in der Liste.
- Tests prüfen Spielzuordnung, Sortierung, Begrenzung und ungültige Einträge.

## Gamer Place v0.43.0

- Rangliste der meistgespielten Titel zeigt jetzt zusätzlich die durchschnittliche Dauer pro Sitzung und den letzten erfassten Spielzeitpunkt.
- Der letzte Spielzeitpunkt stammt ausschließlich aus gültigen Sitzungs-Zeitstempeln; fehlende Zeitstempel werden ausdrücklich gekennzeichnet.
- Tests prüfen Durchschnitt und neuesten Zeitstempel je Spiel.

## Gamer Place v0.42.0

- Gaming-Statistiken zeigen jetzt die fünf meistgespielten Titel anhand zugeordneter, manuell erfasster Spiel-Sitzungen.
- Pro Spiel werden Sitzungsanzahl und erfasste Minuten aufsummiert; nicht zugeordnete oder andere Chronik-Ereignisse zählen nicht.
- Die Rangliste ist nach erfasster Spielzeit sortiert und bleibt bei fehlenden Sitzungen leer statt Werte zu erfinden.

## Gamer Place v0.41.0

- Gaming-Statistiken zeigen jetzt die erfasste Spielaktivität der letzten sieben Tage als Tagesübersicht.
- Jede Tagesanzeige enthält Sitzungsanzahl und erfasste Minuten; Tage ohne Sitzungen bleiben sichtbar.
- Die Auswertung berücksichtigt ausschließlich gültige, manuell erfasste Spiel-Sitzungen und kennzeichnet damit keine automatisch gemessene Nutzung.



## Gamer Place v0.40.0

- Spielzeit-Sitzungen speichern ihre Dauer jetzt als strukturierten Wert und werden separat ausgewertet.
- Gaming-Statistiken zeigen Anzahl, erfasste Sitzungszeit und durchschnittliche Sitzungsdauer.
- Die Sitzungsdauer wird validiert (1 bis 1.440 Minuten); ungültige Werte werden abgewiesen.
- Tests decken gültige und ungültige Sitzungsdauer sowie die Statistikaggregation ab.

## Gamer Place v0.39.18

- Manuell erfasste Spielzeit wird als eigener Aktivitätstyp „Spielzeit-Sitzung“ in der Gaming-History gespeichert.
- Die Chronik kann gezielt nach Spielzeit-Sitzungen gefiltert werden; bestehende Notizen bleiben davon getrennt.
- Tests sichern den neuen Ereignistyp und den Filter.

## Gamer Place v0.39.17

- Backup-Import prüft jetzt auch die pro Spiel erfasste Spielzeit auf gültige, sichere Ganzzahlen und begrenzt sie auf 10.000.000 Minuten.
- Ungültige Spielzeitwerte werden vor der Wiederherstellung abgewiesen; ältere Backups ohne Spielzeit bleiben kompatibel.
- Statistikberechnung ignoriert fehlerhafte lokale Spielzeitwerte statt sie einzurechnen.
- Positive, negative, gebrochene, textbasierte und übergroße Werte sind durch Tests abgedeckt.

## Gamer Place v0.39.16

- Im Game Hub lässt sich die eigene Spielzeit pro Spiel in Minuten ergänzen.
- Die App zeigt die aufsummierte Spielzeit je Spiel und die Gesamtspielzeit in den Gaming-Statistiken.
- Jede Erfassung wird in der lokalen Gaming-History dokumentiert; bestehende Spieldaten bleiben erhalten.
- Aggregation und fehlerhafte Spielzeitwerte sind durch Tests abgesichert.

## Gamer Place v0.39.15

- Pro Spiel sind maximal 500 eigene Ziele und 1.000 manuell erfasste Erfolge erlaubt.
- Backup-Import prüft Anzahl, IDs, Namen, Gamerscore und Status dieser Einträge vor der Wiederherstellung.
- Verständliche Meldungen zeigen an, wenn ein Limit erreicht wurde; Tests sichern beide Grenzen.
- Interne App-Versionskennung an die angezeigte Version angeglichen.

## Gamer Place v0.39.13

- Spielebibliothek begrenzt das Hinzufügen auf maximal 2.000 Spiele; die Grenze gilt sowohl beim normalen Hinzufügen als auch beim Backup-Import.
- Bei erreichter Grenze bleiben vorhandene Spiele unverändert und die App zeigt eine verständliche Meldung.
- Gemeinsame Grenzkonstante und Regressionstest verhindern abweichende Limits.

## Gamer Place v0.39.12

- Gaming-History begrenzt neue Einträge auf maximal 10.000 Ereignisse und prüft Ereignis- sowie Spiel-IDs.
- Backup-Wiederherstellung validiert jeden Chronik-Eintrag, bevor lokale Daten ersetzt werden.
- Tests decken ungültige Chronik-Einträge und das Erreichen des Limits ab.

## Gamer Place v0.39.11

- Backup-Prüfung in ein eigenes, testbares Modul ausgelagert.
- Unbekannte Datenbereiche, ungültige Plattformen und doppelte Spiel-IDs werden vor der Wiederherstellung abgewiesen.
- Größenlimits für Spieleliste, Gaming-History und Feedback schützen vor übergroßen Importdaten.
- Die bestehende Backup-Version 1 bleibt kompatibel; die strengere Prüfung läuft vor dem Schreiben lokaler Daten.
- Die Backup-Prüfung ist mit Negativtests für fehlerhafte Importdaten abgesichert.

## Gamer Place v0.39.10

- Im Game Hub kann für jedes Spiel ein eigenes Coverbild (JPG, PNG oder WebP bis 350 KB) hinzugefügt oder entfernt werden.
- Eigene Cover werden lokal am jeweiligen Spieleintrag gespeichert und in der Bibliothek angezeigt.
- Backup-Wiederherstellung prüft Cover-Daten vor dem Import; unsichere oder zu große Bilddaten werden abgewiesen.
- Cover-Validierung und erlaubte Bildformate sind durch Tests abgesichert.


## Gamer Place v0.39.9

- Spielekatalog von 12 auf über 100 kuratierte Titel erweitert, inklusive Xbox-, PlayStation-, PC- und Nintendo-Auswahl.
- Alternative Namen und gängige Kürzel werden erkannt (z. B. GTA 6, MW3, RDR2 und Pokémon Arceus).
- Die Suche ignoriert Groß-/Kleinschreibung, Akzente und Satzzeichen; exakte Treffer werden priorisiert.
- Vorschläge zeigen unterstützte Plattformen an und wählen bei einem eindeutigen Katalogtreffer eine passende Plattform vor.
- Katalogdaten und Plattformlisten sind unveränderlich; Suchlimit ist begrenzt.


Dein persönlicher Gaming-Hub für Spielebibliothek, Spielziele, Erfolge, Gamerscore, Rangsystem und Gaming-History.

## Aktueller Entwicklungsstand — v0.39.8

- Startseitenbereich „Fortgesetzt spielen“ priorisiert Spiele mit Status „In Arbeit“ vor noch nicht begonnenen oder abgeschlossenen Titeln.
- Spielkarten zeigen Plattform und persönlichen Spielstatus an.


- Dashboard optisch in Richtung des gewünschten Xbox-inspirierten Gamer-Place-Designs überarbeitet: dunkle Oberfläche, grüne Akzente, klare Navigation sowie angepasste Desktop- und Mobilansichten.
- Die irrtümlich ergänzte appweite Gesamtfortschritts-Kachel wurde wieder entfernt. Der Projektfortschritt wird separat in den Chat-Updates ausgewiesen.
- GitHub Actions führt automatisierte Tests und Dateiprüfungen vor der GitHub-Pages-Veröffentlichung aus.



- Die Supabase-Datenbank für Gamer Place ist eingerichtet. Die Migrationen für `player_profiles`, `user_games`, `game_progress`, `game_history`, `xp_ledger` und `coin_ledger` wurden auf das Projekt angewendet.
- Row Level Security ist auf allen sechs Tabellen aktiviert. Richtlinien begrenzen persönliche Datensätze auf den jeweiligen angemeldeten Nutzer; XP- und Coin-Ledger sind für Browser-Clients nur lesbar.
- Die Supabase-Projekt-URL und der öffentliche Publishable Key sind in `src/core/auth-config.js` hinterlegt. Es wird kein Service-Role-Schlüssel im Browser verwendet.
- Die Auth-Oberfläche unterstützt im Code Anmeldung, Registrierung, Passwort-Reset, E-Mail-Bestätigung und Abmeldung. Der echte Anmeldeablauf ist noch nicht mit der veröffentlichten GitHub-Pages-Adresse verifiziert; erlaubte Redirect-URLs und E-Mail-Flows müssen geprüft werden.
- Lokale Profile, Spiele, Fortschritte, Chronik und Smart-Sync-Metadaten bleiben weiterhin im Browser gespeichert. Es gibt noch keine Cloud-Synchronisierung und keine automatische Übertragung in die neuen Tabellen.
- Ein reines Mapping-Modul unter `src/core/cloud-mapping.js` erstellt eine nicht-schreibende Vorschau für Profile, Spiele, Ziele, Erfolge und Chronik. Es benötigt eine stabile lokale Spiel-ID-zu-UUID-Zuordnung und führt keinerlei Netzwerkaufrufe aus.
- Das Mapping ist durch automatisierte Tests abgesichert. Es gibt weiterhin keinen Sync-Client, keine automatische UUID-Zuordnung und keine Cloud-Schreibvorgänge.
- Vor einer Synchronisierung fehlen weiterhin ein dauerhaftes ID-Mapping, ein vollständiger Backup-/Wiederherstellungsablauf, Konfliktregeln und eine sichere Zusammenführung.
- Konto löschen bleibt in der Oberfläche deaktiviert. Die Edge Function unter `supabase/functions/delete-account/index.ts` ist nur ein Entwurf und nicht deployed.
- `PRIVACY_DRAFT.md` ist ein Vorab-Entwurf und muss vor einer öffentlichen Freigabe an die tatsächliche Konfiguration angepasst und rechtlich geprüft werden.



- Neuer Assistent als schwebendes Chatfenster mit Schnellfragen zu Rang, Spielebibliothek und Gaming-History.
- Lokale Vorschau liest ausschließlich ausgewählte, bereinigte Profildaten, Rangwerte, Spielnamen/-status und die letzten fünf Chronik-Einträge.
- Keine Übertragung, keine schreibenden Aktionen und keine echte KI-API-Anbindung. Die Backend-Verbindung bleibt ein späterer, geschützter Schritt.

- Die 70 Level zeigen jetzt zusätzlich den jeweiligen Rangabschnitt (Rekrut bis Kommandant); das aktuelle Level ist semantisch markiert und erhält einen erklärenden Tooltip.
- Aktuelles Rangabzeichen und Rangtitel werden auch in der großen Rangübersicht, im Profilchip und in der rechten Spielerleiste live angezeigt.
- Prestige-Schaltfläche zeigt die konkrete nächste Prestige-Stufe.

- Rangsystem auf den klassischen MW2-Rahmen umgestellt: Level 1–70 und 10 Prestige-Stufen.
- Neue Rangübersicht zeigt alle 70 Level und die zehn Prestige-Stufen. Prestige setzt das Level zurück; Gesamt-XP bleiben erhalten.

- Smart Sync nimmt Screenshots und Clips lokal als Batch auf und erkennt lesbaren Text auf Kartenbildern mit OCR.
- Erkannte Beschriftungen müssen manuell geprüft werden. Eine geprüfte Beschriftung kann als Vorschlag für den nächsten Karten-Pin dienen.
- Pins werden nur an der vom Nutzer angetippten Position gespeichert; OCR bestätigt keine Symbole, Sammelobjekte oder Spielfortschritte.
- Kein Upload, keine Xbox-Live-Verbindung und keine automatische Fortschrittsübernahme.

## Version 0.29.0

- Die Spielauswahl im Karten-Abgleich wird beim erneuten Öffnen und beim Zurückkehren zur App aktualisiert. Neu hinzugefügte Spiele erscheinen dadurch ohne erneutes Laden des Kartenbilds.
- Die bestehende Spielzuordnung und bereits gesetzte Pins bleiben erhalten.

## Version 0.28.0

- Vor dem Setzen von Karten-Pins kann ein Spiel aus der lokalen Bibliothek ausgewählt werden.
- Neue Pins speichern die optionale Spielzuordnung und zeigen den Spielnamen in der lokalen Pin-Liste.
- Bestehende Pins bleiben kompatibel; nicht zugeordnete Pins behalten ihre bisherige Darstellung.

## Version 0.27.0

- OCR-Beschriftungen können nach eigener Prüfung in das Pin-Namensfeld übernommen werden; beim Antippen der Kartenstelle wird der Text als editierbarer Vorschlag angezeigt.
- Nach erfolgreichem Speichern wird das Vorschlagsfeld geleert. Pins bleiben lokal und manuell gesetzt.

## Version 0.26.0

- Smart Sync kann den Text eines importierten Karten-Screenshots optional im Browser mit Tesseract.js 7 (Apache-2.0) auf Englisch und Deutsch auslesen.
- OCR startet nur nach aktivem Klick; beim ersten Start werden Engine und Sprachdaten für Englisch und Deutsch von jsDelivr geladen.
- Die erkannte Beschriftung wird nur angezeigt und muss manuell geprüft werden. Keine automatische Fundort- oder Fortschrittsbestätigung.
- Sichtbarer Bereich „Bildquellen & Rechte“ und Rechte-/Attributionsrichtlinie für Game-Artworks ergänzt.
- IGDB-Partnerschaft ist noch nicht beantragt; Publisher-Rechte bleiben separat zu prüfen.

## Version 0.25.0

- Smart Sync bietet eine kamerafreundliche Foto-/Screenshot-Auswahl für Spielkarten.
- Kartenbilder können im Abgleichbereich geöffnet und mit antippbaren, nummerierten privaten Fundort-Pins versehen werden.
- Pins werden lokal pro Bild gespeichert und können einzeln entfernt werden.
- Noch keine automatische OCR, Objekterkennung, Xbox-Live-Verbindung oder automatische Fortschrittsübernahme.

## Version 0.25.0

- Smart Sync bietet eine direkte Rückkamera-Aufnahme auf unterstützten iPhones und eine Auswahl vorhandener Screenshots.
- Kartenbilder können im Abgleichbereich geöffnet und mit antippbaren, nummerierten privaten Fundort-Pins versehen werden.
- Pins werden lokal pro Bild gespeichert und können einzeln entfernt werden.
- Noch keine automatische OCR, Objekterkennung, Xbox-Live-Verbindung oder automatische Fortschrittsübernahme.

## Version 0.24.0

- Spielkarten erhalten je nach erkanntem Spielgenre passende, eigens erstellte Bildwelten (Urban/Action, Racing und Fantasy/Open World).
- Artwork wird lokal aus dem App-Paket geladen und funktioniert auch offline.
- Keine fremden Coverbilder oder Markenlogos eingebettet; offizielle Cover-Integration bleibt ein eigener späterer Schritt mit geprüften Bildquellen.

## Version 0.23.1

- Rangabzeichen verändern ihre Form und Darstellung passend zu den erreichten Rangstufen und Prestige.
- Rangstufen bleiben lokal und sind weiterhin keine serverseitig verifizierten Rewards.

## Version 0.23.0

- Originale Gamer-Place-Weltgrafik als SVG-Asset in Hero-Bereich und Spielkarten integriert
- Rangabzeichen und XP-Leisten erhalten eine eigenständige, militärisch inspirierte MW2-Anmutung
- Bei einem tatsächlichen Levelaufstieg wird optional ein eigens synthetisierter kurzer Rangaufstiegs-Sound abgespielt
- Der Rangaufstiegston lässt sich über die vorhandene Sound-Einstellung abschalten; keine fremden Spiel-Audioassets

## Version 0.22.0

- Dashboard visuell verdichtet: atmosphärischere Hero-Fläche, stärkere Spielkarten, tiefere Kartenebenen und klarere Akzentdetails
- Statistik- und Aktivitätskarten erhalten mehr visuelle Präsenz, ohne Demo-Werte zu erfinden
- Mobile Navigation auf fünf klare Ziele reduziert: Home, Games, Sync, History und Setup
- Mobile Abstände, Kartenhöhen und Touch-Flächen überarbeitet
- Farbwelt bleibt Graphit/Anthrazit mit zurückhaltendem Khaki; keine Neon- oder Fremd-Illustrationen

## Version 0.19.0

- Smart Sync: einzelne vorgemerkte Dateien können gezielt aus dem Batch entfernt werden
- Gesamter Batch kann mit einer Aktion geleert werden
- Batch-Zähler und Dateiliste werden nach jeder Änderung neu aufgebaut
- Automatisierte Tests für gezieltes Entfernen und vollständiges Leeren ergänzt
- Die Dateien werden weiterhin nur als Metadaten vorgemerkt; keine OCR oder Uploads

## Version 0.20.0

- Smart-Sync-Batches bleiben nach einem Neuladen im lokalen Browser erhalten
- Gespeichert werden ausschließlich Dateimetadaten und Prüfstatus, niemals die ausgewählten Bild-/Videodateien
- Wiederherstellung validiert Dateityp, Größe, Status und Metadaten; ungültige Einträge werden verworfen
- Smart-Sync-Metadaten sind Bestandteil des lokalen JSON-Backups und werden beim Wiederherstellen wieder in die Importliste geladen
- Batch-Metadaten bleiben lokal und werden nicht zwischen Geräten synchronisiert

## Version 0.21.0

- Smart Sync erzeugt auch nach dem Entfernen einzelner Einträge weiterhin eindeutige Element-IDs
- Regressionstest deckt das Entfernen und anschließende Hinzufügen in einem Batch ab

## Version 0.17.0

- Integrierter lokaler Spielkatalog mit Suche nach bekannten Titeln und passenden Plattformvorschlägen
- Eigene Spiele können weiterhin frei eingetragen werden; der Katalog ist eine Hilfe und keine Einschränkung
- Katalogsuche und exakte Titelauflösung sind als separates Kernmodul getestet

## Version 0.16.0

- Lokales XP-Rangsystem mit 55 Levels und MW2-inspiriertem Prestige-Fortschritt
- 25 XP für bestätigte Spielziele und 100 XP für manuell bestätigte Erfolge
- XP-Vergabe wird über eindeutige Ereignisschlüssel gegen doppelte Belohnungen geschützt
- Prestige kann ab Level 55 nach Bestätigung aktiviert werden; Level startet neu, Prestige und Gesamt-XP bleiben erhalten
- Rangkarte und rechte XP-Leiste zeigen Level, Titel, aktuellen Fortschritt und Prestige
- Rangsystem ist derzeit lokal und nicht serverseitig manipulationssicher; Online-Rewards werden erst mit sicherem Backend freigegeben

## Profil v0.15.0

- Spielerprofil erweitert: eigenes Profilbild (JPG/PNG/WebP bis 500 KB), sechs Avatar-Stile und vier abgestimmte Profilhintergründe
- Profilbild und Hintergrund werden lokal gespeichert und in Profilvorschau, Kopfzeile und Spielerleiste angezeigt
- Bildtyp und Größe werden geprüft; ungültige Bilddaten werden abgewiesen
- Keine öffentliche Profilfreigabe oder Cloud-Synchronisierung: Profil bleibt lokal in diesem Browser


- Backup-Wiederherstellung aus einer JSON-Datei mit Prüfung von Produktkennung, Version und Datenformat
- Vor dem Ersetzen lokaler Daten wird ein Sicherheits-Backup heruntergeladen; bei Speicherfehlern wird eine Rücksetzung versucht
- Lokales Backup enthält jetzt auch die persönlichen Einstellungen
- Einstellungsbereich mit drei lokal gespeicherten Farbschemata, reduzierter Bewegung und optionalen Oberflächen-Tönen
- Profilbearbeitung und lokale Backup-Erstellung direkt aus den Einstellungen
- Privatsphäre-Voreinstellung für das künftige Community-Profil; derzeit ohne öffentliche Profile
- Support-Bereich zeigt die letzten fünf lokal gespeicherten Meldungen mit Typ, Zeitpunkt, lokaler ID und Status
- Meldungen erhalten eine eindeutige lokale Kennung; Übersicht aktualisiert sich direkt nach dem Speichern
- Integrierter Support-Bereich mit FAQ zu lokaler Speicherung, Backups, Xbox-Synchronisierung und Browserdaten
- Direkte Verknüpfungen zu lokalem Feedbackformular, Diagnosewerkzeug und Backup-Export
- Support-Status klar gekennzeichnet: noch kein Server-Posteingang oder Ticket-System; Meldungen bleiben lokal

- Lokales Backup als JSON-Datei: exportiert Spiele, Profil, Gaming-History, Feedback-Meldungen und Tutorial-Status aus diesem Browser; keine Cloud-Übertragung.

- Spielerprofil bietet sechs dezente Avatar-Varianten; Auswahl wird lokal gespeichert und in Profilchip sowie Seitenleiste angezeigt
- Wochenaktivität wird aus echten lokalen Chronik-Einträgen berechnet; leere Tage bleiben ohne erfundene Aktivität
- Dashboard zeigt die Zahl der manuell freigeschalteten Erfolge statt eines nicht vorhandenen Coins-Guthabens
- Dashboard-Kacheln für zuletzt hinzugefügte Spiele werden aus der lokalen Bibliothek befüllt und öffnen direkt den passenden Game Hub
- Rechte Aktivitätsleiste zeigt die letzten lokal protokollierten Aktionen
- Dashboard-Layout an die bestätigte Referenz angepasst: kompakte dunkle Karten, reduzierte warme Akzentfarbe und rechte Spieler-/Aktivitätsleiste auf großen Bildschirmen
- Responsive Darstellung für Smartphone, Tablet und Desktop überarbeitet
- Daten in der rechten Profilübersicht bleiben als Demo-/Platzhalter gekennzeichnet

- Eigenes Gamer-Place-App-Symbol als skalierbares SVG für PWA, Browser und Desktop-Verknüpfungen
- Animierter Startbildschirm beim App-Start mit Berücksichtigung der Systemeinstellung für reduzierte Bewegung
- PWA-Manifest mit App-Name, Start-URL, Standalone-Modus und Icon
- Responsive App-Oberfläche für Desktop und Mobilgeräte
- Gamer Place Branding, Desktop-Sidebar und mobile Navigation
- Spielerübersicht mit ausdrücklich als Demo gekennzeichneten Werten
- Einführungs-Tutorial beim ersten Start, jederzeit erneut aufrufbar
- Lokales Demo-Spielerprofil mit Spielername und Bio
- Sichtbare Gaming-History mit Filterung nach Aktivität, Quelle und Suchbegriff; protokolliert neue Spiele, Statusänderungen, erledigte Ziele und manuell bestätigte Erfolge
- Persönliche lokale Spielebibliothek mit Plattformauswahl
- Game Hub pro Bibliothekseintrag mit Status, eigenen Notizen, individuellen Spielzielen und manuell gepflegten Erfolgen
- Spielziele abhaken und den persönlichen Ziel-Fortschritt pro Spiel sehen
- Erfolge manuell mit Gamerscore eintragen, abhaken, gezielt entfernen und Freischaltungsfortschritt sehen
- Feedback- und Fehlerformular mit Kategorie, Beschreibung, App-Version und Geräteinformationen
- Developer Assistant mit technischer Diagnoseübersicht und JSON-Export
- Automatische Selbsttests für wichtige Oberflächenelemente, lokalen Speicher sowie Profil- und Bibliotheksdaten
- Sichtbare Systemprüfungen mit Status und verständlicher Fehlerbeschreibung
- Erfassung von JavaScript-Fehlern und unbehandelten Promise-Fehlern während der Sitzung
- Diagnosebericht enthält App-Version, Geräte-/Bildschirmdaten, Online-Status, Modulstatus und lokale Speicher-Metadaten (Schlüsselname und Zeichenanzahl, keine Speicherwerte)
- Sichtbare App-Meldungen für erfolgreiche Aktionen und Fehler
- Service-Worker-Grundlage mit Cache für App-Shell und Offline-Fallback
- Reduzierte Bewegung bei entsprechender Systemeinstellung
- Zentrales Eingabe- und Speicher-Kernmodul mit automatisierten Tests
- Profilmodell aus der UI-Orchestrierung ausgelagert und separat getestet
- Diagnoseprüfungen greifen auch bei gesperrtem lokalem Speicher über den sicheren Speicheradapter zu

## Struktur

- `index.html` — App-Einstieg und Oberfläche
- `styles/app.css` — Designsystem und responsive Layout
- `src/app.js` — App-Start und UI-Orchestrierung
- `src/core/storage.js` — zentraler Adapter für lokalen JSON-/Textspeicher
- `src/core/validation.js` — gemeinsame Validierung für Spielerprofile und Spieleinträge
- `src/core/library.js` — reine Funktionen zum Hinzufügen, Entfernen, Aktualisieren, Suchen und Erkennen doppelter Spiele
- `src/core/profile.js` — einheitliche Profil-Erstellung mit Validierung und Zeitstempel
- `src/core/history.js` — lokale Chronik-Ereignisse, Deduplizierung und Filter
- `src/core/catalog.js` — lokaler Spielkatalog mit Suche und Plattformmetadaten
- `src/core/smart-sync.js` — validierte Smart-Sync-Batchaufnahme und Review-Status
- `tests/core.test.js` — automatisierte Tests der Kernmodule
- `package.json` — Testbefehl auf Basis von Node.js
- `database/` — SQL-Entwürfe und angewendete, versionierte Migrationen
- `manifest.webmanifest` — PWA-Metadaten und Installationssymbol
- `assets/gamer-place-icon.svg` — skalierbares App- und Browser-Symbol
- `ARCHITECTURE.md` — technische Gesamtarchitektur

## Version 0.5.1

- Fehler in der Zielanzeige behoben: Zielzeilen enthalten ausschließlich Zielaktionen und lösen keine Erfolgsvariablen mehr aus.
- Erfolgslisten-Löschaktion ist ausschließlich in der Erfolgsanzeige verdrahtet.
- Checkbox-Aktionen lesen jeweils den aktuell gespeicherten Spielstand, damit mehrere Änderungen nicht auf veralteten Listen basieren.

## Version 0.5.0

- Manuell eingetragene Erfolge lassen sich einzeln und nach Sicherheitsabfrage entfernen.

## Version 0.4.0

- Game Hub um manuelle Erfolgslisten mit Gamerscore ergänzt.
- Erfolge können eingetragen und als freigeschaltet markiert werden; Gesamt- und freigeschalteter Gamerscore werden berechnet.
- Keine Xbox-Synchronisierung: Einträge und Status sind manuell und lokal.
- Kernfunktionen für Erfolgslisten und Gamerscore-Berechnung mit Tests abgesichert.

## Version 0.3.0

- Game Hub um persönliche Ziellisten erweitert: Ziele hinzufügen, abhaken und Fortschritt sehen.
- Ziele werden pro Spiel lokal gespeichert; doppelte und leere Ziele werden abgewiesen.
- Kernfunktionen für Ziellisten und Fortschrittsberechnung mit automatisierten Tests abgesichert.

## Version 0.2.1

- Profil-Erstellung in ein eigenes Kernmodul ausgelagert.
- Profilvalidierung, Normalisierung und Zeitstempel werden zentral verarbeitet und getestet.
- Die Suche in der Kopfzeile filtert die persönliche Spielebibliothek live nach Name, Plattform, Status und eigenen Notizen.
- Suchtrefferzahl bleibt von der tatsächlichen Anzahl der Bibliothekseinträge getrennt.
- Diagnose- und Tutorial-Zugriffe auf den lokalen Speicher gegen blockierten Speicher abgesichert.
- App-Shell-Cache und Modulübersicht aktualisiert.

## Version 0.1.7

- Automatisierte Tests für Profil- und Spieleingabevalidierung ergänzt.
- Tests für JSON-/Textspeicher, beschädigte JSON-Daten, fehlenden Speicher und Speicherfehler ergänzt.
- Fehler behoben: Schreibvorgänge melden bei nicht verfügbarem localStorage jetzt korrekt einen Fehler statt einen Erfolg.
- App- und Service-Worker-Cache-Version gemeinsam auf 0.1.7 angehoben.

## Tests ausführen

Im Ordner `v2`:

```bash
npm test
```

Der Testlauf verwendet den integrierten Node.js-Test-Runner und benötigt keine zusätzlichen Pakete.

## Wichtige Einschränkungen

Dies ist weiterhin eine lokale Frontend-Demo. Profil, Spiele, Notizen und Feedback werden im lokalen Browser-Speicher abgelegt. Feedback wird noch nicht an einen Server übertragen. Der Developer Assistant ist in dieser Demo nur ein lokales Entwicklungswerkzeug und noch nicht durch eine echte Besitzerrolle geschützt; vor öffentlicher Freigabe muss der Zugriff serverseitig abgesichert werden. Daten werden noch nicht zwischen Geräten synchronisiert.

Die Offline-Grundlage cached nur die App-Shell. Lokale Daten bleiben browsergebunden; es gibt noch keine geräteübergreifende Synchronisierung oder Konfliktauflösung.

Noch nicht abgeschlossen sind der verifizierte Auth-Produktivtest, die geräteübergreifende Datensynchronisierung, Xbox-Synchronisierung, ein echter Screenshot-/Video-Scanner, das Rewards-Backend, Community und Karten-Backend. Level- und Coins-Werte bleiben lokal bzw. Demo-Platzhalter. Die Supabase-Datenbank und ihre RLS-Regeln sind bereits auf dem gehosteten Projekt eingerichtet; weitere gehostete Auth-, Storage- oder Edge-Function-Konfigurationen wurden nicht vorgenommen.

## Entwicklung

Die Oberfläche liegt im Branch `v2-rebuild`, Ordner `/v2`. Vor einer öffentlichen Veröffentlichung sind technische Tests, Backend-Anbindung und eine vollständige Prüfung erforderlich.


## Preview deployment
This repository is the isolated public preview of Gamer Place v2. It is separate from the main GTA VI Companion repository and deploys through GitHub Actions after tests pass.


## Version 0.39.15

- Neue Live-Statistikübersicht für die persönliche Spielebibliothek.
- Zeigt aktive und abgeschlossene Spiele, Ziel- und Erfolgsfortschritt, freigeschalteten Gamerscore sowie Aktivitätstage der letzten sieben Tage.
- Plattformverteilung wird automatisch aus den vorhandenen Spieleinträgen berechnet.
- Kennzahlen werden ausschließlich aus lokalen Daten abgeleitet; bestehende Spielstände werden nicht verändert.
- Kernlogik mit automatisierten Tests abgesichert.


## Version 0.51.0

- Komplettes Oberflächen-Farbkonzept auf tiefes Graphit, Schwarz, Silber und warmes Champagner-Gold umgestellt; grüne Akzentfarben und grünstichige Zustände entfernt.
- Hero-Bereich, Navigation, Statusanzeigen, Rang-/XP-Elemente, Buttons, Karten, Formulare und mobile Navigation auf das neue neutrale Design abgestimmt.
- Die Spielbibliothek und die zuletzt gespielten Titel verwenden jetzt die eigens erstellten, großflächigen Genre-Artworks als Coverflächen.
- Tactical-, Open-World-, Fantasy- und Racing-Artworks sowie das Gamer-Place-Emblem farblich auf das neue Design abgestimmt.
- Cover-Karten, Lesbarkeit, Kontrast, Abstände und responsive Darstellung weiter vereinheitlicht.
- Service-Worker-Cache und sichtbare App-Version auf 0.51.0 aktualisiert.
- Keine vorhandenen Spielstände, Profile oder lokalen Bibliotheksdaten verändert.


## Version 0.52.0 — Dashboard-Neuaufbau

- Startseite als mehrteiliges Gaming-Dashboard neu strukturiert, orientiert an den bereitgestellten Desktop- und iPhone-Referenzen.
- Großes visuelles Hero-Banner, eigenständige Spiele-Entdecken-Leiste mit fünf Genre-Coverkarten sowie Community-, Smart-Sync- und Erfolge-Einstiege ergänzt.
- Navigation um Game Hubs und Freunde erweitert.
- Entdeckungskarten übernehmen den ausgewählten Spielnamen in das Bibliotheksformular; es werden keine Spiele automatisch hinzugefügt.
- Keine erfundenen Spieler, Freunde, Mitgliederzahlen, Erfolge oder Fortschrittswerte eingebaut.
- Mobile und Desktop-Dashboard mit separaten Raster-, Cover- und Bannerlayouts ausgestattet.
- Service-Worker-Cache und sichtbare App-Version auf 0.52.0 aktualisiert.


## Version 0.53.0 — Visual library and community layer

- Erweiterte visuelle Spiele-Entdecken-Karten für Western, Survival-Horror und Sci-Fi; insgesamt acht Titel-/Genre-Einstiege.
- Zusätzliche eigenständige Cover-Illustrationen für Western, Horror, Sci-Fi, Sandbox und farbenfrohe Abenteuer.
- Automatische Genre-Zuordnung in Bibliothek und Dashboard-Vorschau erweitert; hochgeladene persönliche Cover bleiben vorrangig.
- Community-Zone mit vier Club-Kategorien und großem visuellen Banner ergänzt.
- News-, Release- und Update-Bereiche als gestaltete Vorschau-Karten aufgebaut; keine erfundenen Termine oder Live-Daten.
- Akzentfarbe an die Xbox-Grün-Referenz angepasst.
- Offline-App-Shell und App-Version auf 0.53.0 aktualisiert.
