# Bildquellen, Nutzungsrechte und Attribution

Stand: 31.12.2026  
Projekt: Gamer Place – GitHub-Pages-Vorschau

## Aktueller Status

- Die aktuell eingebauten Genre-Grafiken sind eigens für Gamer Place erstellte SVG-Platzhalter.
- Es werden derzeit keine offiziellen Publisher-Cover oder IGDB-Bilder ausgeliefert.
- Die bloße Auffindbarkeit eines Bildes in einem Store, einer Suchmaschine oder einer Spieledatenbank ist keine Nutzungserlaubnis.

## IGDB – geprüfte Rahmenbedingungen

Offizielle Informationen:
- Partnerschaft: https://www.igdb.com/partners
- API-Dokumentation: https://api-docs.igdb.com/
- Bildrichtlinien: https://github-wiki-see.page/m/twitchtv/igdb-contribution-guidelines/wiki/Artwork
- Cover-Richtlinien: https://github-wiki-see.page/m/twitchtv/igdb-contribution-guidelines/wiki/Cover

Die IGDB-Partnerschaftsseite erklärt:
- Die API ist für nicht-kommerzielle Nutzung unter den Standardbedingungen verfügbar.
- Für kommerzielle Produkte oder Dienste ist eine kommerzielle Partnerschaft erforderlich. IGDB nennt unter anderem Werbung, Abonnements, In-App-Käufe, Affiliate-Einnahmen und Sponsoring als Monetarisierungsformen.
- Die kommerzielle Partnerschaft und API-Nutzung werden laut IGDB derzeit kostenlos angeboten.
- Partner dürfen IGDB-Daten und -Medien im Rahmen der geltenden Bedingungen in ihrem Produkt anzeigen, lokal speichern und für die Darstellung skalieren.
- Eine sichtbare, leicht auffindbare Attribution zu IGDB.com ist erforderlich.
- IGDB erteilt keine Unterlizenz für Rechte Dritter an den enthaltenen Medien. Die Verantwortung für die Einhaltung der jeweiligen Publisher- und sonstigen Rechte bleibt beim Projektbetreiber.

Die IGDB-Beitragsrichtlinien verlangen offizielle Artworks und schließen Fanart aus. Das ist eine Qualitätsvorgabe für Beiträge zur Datenbank und ersetzt keine gesonderte Rechteprüfung.

## Technische Sicherheitsregeln

1. Keine Twitch-/IGDB-Client-Secrets oder Access Tokens in HTML, JavaScript, GitHub Pages, öffentlichen JSON-Dateien oder Git-Commits ablegen.
2. Die aktuelle Website ist eine statische GitHub-Pages-App. Eine sichere Live-API-Anbindung benötigt einen geschützten serverseitigen Vermittler bzw. eine geeignete Backend-Funktion.
3. Vor dem Einbau eines konkreten Bildes Quelle, Titel/Spielzuordnung, Rechtehinweise und erlaubte Nutzungsart dokumentieren.
4. Bei unklaren Publisher-Rechten das Bild nicht veröffentlichen; stattdessen den bestehenden eigenen Platzhalter verwenden.
5. Attribution sichtbar im Bereich „Bildquellen & Rechte“ halten und bei Änderungen der Datenquelle aktualisieren.

## Freigabe-Checkliste pro Bildquelle

- [ ] Konkretes Spiel und passendes offizielles Cover/Artwork verifiziert
- [ ] Bildquelle und Original-URL dokumentiert
- [ ] Publisher-/Rechteinhaber-Nutzungsbedingungen geprüft
- [ ] Nutzung in einer öffentlichen Website/App erlaubt
- [ ] Speicherung, Zuschnitt und CDN-/Backend-Auslieferung erlaubt (falls genutzt)
- [ ] Erforderliche Credits/Attribution ergänzt
- [ ] Bild lokal oder über eine zulässige Quelle eingebunden
- [ ] Darstellung auf Desktop und iPhone geprüft

## Nächster Integrationsschritt

Vor einer Live-IGDB-Anbindung muss feststehen, ob Gamer Place dauerhaft nicht-kommerziell bleibt oder später monetarisiert werden soll. Danach werden API-Zugang und ggf. Partnerschaft geklärt. Zugangsdaten gehören ausschließlich in serverseitige Secrets, niemals in das öffentliche Repository.
