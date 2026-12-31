# Externe Spieledaten und Bildrechte

Stand: 31.12.2026  
Projekt: Gamer Place – kostenloses, nicht-kommerzielles Gaming-Projekt

## Verbindliche Projektregeln

- Gamer Place bleibt kostenlos und ohne Werbung, Abonnements, In-App-Käufe, Affiliate-Einnahmen oder Sponsoring.
- Externe Spieledaten und Bilddateien werden technisch und rechtlich getrennt behandelt.
- Eine API-Lizenz oder Datenbankpartnerschaft ist keine pauschale Lizenz an Marken, Logos, Screenshots oder Cover-Artworks Dritter.
- Bis eine konkrete Bildnutzung belastbar freigegeben ist, zeigt Gamer Place nur eigene Grafiken und vom jeweiligen Nutzer selbst bereitgestellte Cover.
- Die im Repository enthaltenen Genre-Motive (SVG) sind eigens für Gamer Place erstellte, franchise-neutrale Illustrationen. Sie dürfen als eigene Projektgrafiken verwendet werden; sie enthalten bewusst keine Publisher-Logos, Figuren oder offiziellen Cover.
- Keine API-Schlüssel, Client-Secrets oder Access Tokens in Browser-Code, GitHub Pages, öffentlichen Dateien oder Git-Commits.

## IGDB – verifizierter technischer und vertraglicher Stand

Offizielle Quellen:
- [IGDB FAQ](https://www.igdb.com/faq)
- [IGDB API-Dokumentation](https://api-docs.igdb.com/)
- [IGDB Partnerschaft](https://www.igdb.com/partners)
- [IGDB Image Policy](https://www.igdb.com/content-policy)
- [Twitch Developer Services Agreement](https://www.twitch.tv/p/legal/developer-agreement/)

### API und Metadaten

- IGDB beschreibt die API als kostenlos.
- Die API-Dokumentation nennt die kostenlose Nutzung für nicht-kommerzielle Projekte unter dem Twitch Developer Services Agreement.
- Für monetarisierte Produkte ist laut IGDB eine kommerzielle Partnerschaft erforderlich; IGDB nennt diese derzeit ebenfalls kostenlos.
- IGDB erwartet sichtbare, nutzerseitige Attribution.
- IGDB erlaubt das lokale Speichern/Caching der über die API bezogenen Daten und empfiehlt, Daten zu cachen, um API-Anfragen zu reduzieren.
- Authentifizierung erfolgt serverseitig über Twitch OAuth2 mit Client ID und Client Secret. Die IGDB-API akzeptiert keine direkten Browser-Anfragen (CORS); IGDB empfiehlt einen Backend-Proxy.
- Dokumentierte Rate Limits: 4 Requests pro Sekunde und maximal 8 gleichzeitig offene Requests.

### Cover, Screenshots und Artworks

Die IGDB-Partnerseite sagt, dass kommerzielle Partner die über IGDB bereitgestellten Daten und Medien im eigenen Produkt anzeigen, speichern und anpassen dürfen. Sie stellt aber ausdrücklich klar, dass IGDB keine Rechte Dritter am Inhalt gewährt oder unterlizenziert und keine Zusicherung zu einzelnen Medien, Medientypen oder Publishern gibt.

Daraus folgt:
- Eine API-Nutzungsberechtigung ist nicht automatisch eine urheberrechtliche Freigabe jedes Covers.
- Eine IGDB-Partnerschaft allein beseitigt die Rechtefrage an Publisher-Medien nicht.
- Vor öffentlicher Anzeige, lokaler Speicherung, Größenänderung oder Weiterleitung eines konkreten Covers muss die passende Rechtsgrundlage für genau dieses Medium und den konkreten Nutzungsweg dokumentiert sein.
- Die IGDB Image Policy beschreibt, welche Bilder auf IGDB hochgeladen werden dürfen. Sie ist keine allgemeine Lizenz für Gamer Place, fremde Bilder weiterzuverwenden.
- Die dort erwähnte US-amerikanische Fair-Use-Doktrin ist keine automatische Erlaubnis nach deutschem oder EU-Recht.

### Projekt-Eignung

IGDB ist für eine spätere, serverseitige Metadaten-Suche ein geeigneter Kandidat. Die Nutzung von Metadaten wird getrennt von der Cover-Anzeige vorbereitet. Vor Live-Betrieb müssen das konkrete Twitch/IGDB Developer Agreement, der Projektstatus und die aktuelle Attribution-Anforderung noch einmal direkt anhand des dann geltenden Vertrags geprüft werden.

## Andere geprüfte Quelle: RAWG

Offizielle Quellen:
- [RAWG API-Dokumentation und Terms](https://rawg.apidocumentation.com/)
- [RAWG API Terms](https://rawg.io/tos_api)

RAWG nennt Attributionspflichten und Nutzungsgrenzen für den kostenlosen Zugang. RAWG erklärt zugleich, dass es nicht Eigentümer aller bereitgestellten Bilder oder Daten ist und keine Rechte Dritter überträgt. Deshalb ist RAWG keine pauschal rechtssichere Cover-Quelle und wird für die erste Integration nicht ausgewählt.

## Technische Zielarchitektur – noch nicht live

1. Browser fragt nur eine eigene, geschützte Backend-Funktion an.
2. Backend verwaltet Twitch Client ID, Client Secret und kurzlebige Access Tokens ausschließlich als serverseitige Secrets.
3. Backend fragt IGDB mit eng begrenzten Feldern und Limits ab.
4. Metadaten werden normalisiert und mit Quelle, externer ID und Abrufzeit versehen.
5. Die Oberfläche zeigt zunächst nur erlaubte Metadaten; Cover-URLs werden standardmäßig nicht an die Oberfläche durchgereicht.
6. Nutzer-Cover und eigene Gamer-Place-Grafiken bleiben unabhängig von der externen Datenquelle.
7. Caching, Rate-Limit-Behandlung, Fehlerzustände und Attribution werden vor Live-Schaltung getestet.

## Offene Freigabepunkte vor Live-Anbindung

- [ ] Betreiberkonto und Twitch Developer Agreement durch den Projektbetreiber bestätigt
- [ ] Nicht-kommerzieller Status und tatsächlicher Einsatzumfang geprüft
- [ ] Sichtbare IGDB-Attribution in der Oberfläche eingebaut
- [ ] Serverumgebung und Secret-Verwaltung festgelegt
- [ ] Datenschutzprüfung für Server-Logs, IP-Adressen und Suchanfragen abgeschlossen
- [ ] Verteiltes Per-User-Rate-Limit und belastbares Caching implementiert und getestet
- [ ] API-Abfragen, Rate Limits, Caching und Fehlerbehandlung getestet
- [ ] Cover-Nutzung pro Quelle/Medium separat rechtlich geklärt
- [ ] Keine unzulässigen Bild-URLs oder Medien im Frontend

## Aktueller Umsetzungsstatus

- [x] Trennung von Metadaten und Bildrechten dokumentiert
- [x] Eigene Genre-SVGs für zusätzliche Spielkategorien ergänzt und als Projektgrafiken dokumentiert
- [x] Technische IGDB-Sicherheitsanforderungen dokumentiert
- [x] RAWG als nicht hinreichende pauschale Cover-Freigabe bewertet
- [x] Client-Vertrag für spätere authentifizierte Katalogsuche vorbereitet und lokal getestet
- [ ] Live-API-Verbindung
- [ ] Supabase Edge Function / Secrets
- [ ] Öffentliche Cover-Auslieferung

Es wurden keine Änderungen am gehosteten Supabase-Projekt vorgenommen.
