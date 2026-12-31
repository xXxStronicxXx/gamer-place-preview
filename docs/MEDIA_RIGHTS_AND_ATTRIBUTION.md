# Bildquellen, Nutzungsrechte und Attribution

Stand: 31.12.2026  
Projekt: Gamer Place – GitHub-Pages-Vorschau

## Projektentscheidung

Gamer Place soll dauerhaft kostenlos und für alle zugänglich sein. Aktuell ist keine Monetarisierung vorgesehen. Es werden daher keine Werbung, Abonnements, In-App-Käufe, Affiliate-Einnahmen oder Sponsoring-Funktionen eingeplant.

## Aktueller Status

- Die aktuell eingebauten Genre-Grafiken sind eigens für Gamer Place erstellte SVG-Platzhalter.
- Es werden derzeit keine offiziellen Publisher-Cover oder IGDB-Bilder ausgeliefert.
- Die bloße Auffindbarkeit eines Bildes in einem Store, einer Suchmaschine oder einer Spieledatenbank ist keine Nutzungserlaubnis.

## IGDB – geprüfte Rahmenbedingungen

Offizielle Informationen:
- FAQ: https://www.igdb.com/faq
- Partnerschaft: https://www.igdb.com/partners
- API-Dokumentation: https://api-docs.igdb.com/
- Bildrichtlinien: https://www.igdb.com/content-policy

Nach dem aktuell geprüften IGDB-FAQ und der Partnerschaftsseite:
- Die IGDB-API ist kostenlos. Nicht-kommerzielle Projekte können sie unter den Standardbedingungen nutzen.
- Wenn ein Produkt monetarisiert wird oder monetarisiert werden soll (z. B. Werbung, Abonnements, In-App-Käufe, Affiliate-Einnahmen oder Sponsoring), verlangt IGDB eine kommerzielle Partnerschaft. Diese wird laut IGDB derzeit ebenfalls kostenlos angeboten.
- Für die Integration ist eine sichtbare, leicht auffindbare Attribution zu IGDB.com erforderlich.
- IGDB beschreibt für kommerzielle Partner die Nutzung, Speicherung und Größenanpassung der über IGDB bereitgestellten Daten und Medien im eigenen Produkt.
- IGDB erteilt keine Unterlizenz für Rechte Dritter an den enthaltenen Medien. Die Verantwortung für die Einhaltung der jeweiligen Publisher- und sonstigen Rechte bleibt beim Projektbetreiber.
- Die allgemeine Erlaubnis zur Nutzung der API ist deshalb nicht automatisch eine pauschale Freigabe sämtlicher Publisher-Cover für jede Art der Veröffentlichung.

Die IGDB-Bildrichtlinien beschreiben, welche Medien auf IGDB hochgeladen werden dürfen. Sie ersetzen keine gesonderte Prüfung der Rechte an konkreten Bildern.

## Konsequenz für Gamer Place

1. Wir planen Gamer Place als kostenloses, nicht-kommerzielles Projekt.
2. Wir können die IGDB-API unter den nicht-kommerziellen Standardbedingungen prüfen und für Spieledaten vorbereiten.
3. Bevor offizielle Cover oder Artworks öffentlich angezeigt werden, prüfen wir die konkrete Bildnutzung und die Rechtebedingungen.
4. Wenn die Bildrechte nicht eindeutig sind, bleiben die eigenen Gamer-Place-Grafiken als Platzhalter bestehen.
5. Falls sich später eine Monetarisierung ändert, muss vorab die erforderliche IGDB-Partnerschaft geklärt werden.

## Technische Sicherheitsregeln

1. Keine Twitch-/IGDB-Client-Secrets oder Access Tokens in HTML, JavaScript, GitHub Pages, öffentlichen JSON-Dateien oder Git-Commits ablegen.
2. Die aktuelle Website ist eine statische GitHub-Pages-App. Die IGDB-API unterstützt keine direkten Browser-Anfragen (CORS); die Dokumentation empfiehlt einen geschützten serverseitigen Proxy.
3. Eine Live-Anbindung benötigt daher eine geschützte Backend-Funktion oder einen anderen serverseitigen Vermittler. Zugangsdaten gehören ausschließlich in serverseitige Secrets.
4. Vor dem Einbau eines konkreten Bildes Quelle, Titel/Spielzuordnung, Rechtehinweise und erlaubte Nutzungsart dokumentieren.
5. Attribution sichtbar im Bereich „Bildquellen & Rechte“ halten und bei Änderungen der Datenquelle aktualisieren.

## Freigabe-Checkliste pro Bildquelle

- [ ] Konkretes Spiel und passendes offizielles Cover/Artwork verifiziert
- [ ] Bildquelle und Original-URL dokumentiert
- [ ] Publisher-/Rechteinhaber-Nutzungsbedingungen geprüft
- [ ] Nutzung in einer öffentlichen Website/App erlaubt
- [ ] Speicherung, Zuschnitt und Backend-Auslieferung erlaubt (falls genutzt)
- [ ] Erforderliche Credits/Attribution ergänzt
- [ ] Bild lokal oder über eine zulässige Quelle eingebunden
- [ ] Darstellung auf Desktop und iPhone geprüft

## Nächster Integrationsschritt

Die nicht-kommerzielle IGDB-API-Nutzung kann vorbereitet werden. Vor einer öffentlichen Anzeige der Bilder müssen die Nutzungsrechte der konkreten Medien geklärt sein. Erst danach wird die sichere serverseitige Anbindung umgesetzt.