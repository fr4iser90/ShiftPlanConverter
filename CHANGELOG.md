# Änderungsprotokoll

Deutsch. Englische Fassung: [CHANGELOG.en.md](./CHANGELOG.en.md)

Format angelehnt an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/).
Version in [`src/version.json`](./src/version.json) (auch Footer der Web-App).

## 0.3.0 — 2026-12-14

### Hinzugefügt
- Wartungs-/Stabilitäts-Hinweis (README, Hilfe-Modal, Footer): keine offene LOGA-API — der Converter wertet das PDF-Exportformat von LOGA3 aus, LOGA-Änderungen können die Erkennung betreffen; Wartung Patrick Böhme, KI-gestützt via lokal gehosteter KI (keine Daten an Dritte)
- Fail-loud bei unbekanntem PDF-Format: klarer Hinweis („Kein bekanntes LOGA-Zeitabrechnungs-Format erkannt“) + Feedback-Weg statt stiller „keine Einträge“-Meldung; die Meldung erscheint jetzt auch in der Vorschau
- Fixture-Tests für den Zeitabrechnungs-Parser: `tests/fixtures/zeitabrechnung-anonym.txt` + `tests/parserZeitabrechnung.test.js`
- Mapping-Vorschläge & Struktur-Feedback: machine-lesbares JSON-Blöckchen (Marker `SHIFTPLAN-MAPPING-JSON`) im Mail-Body — Grundlage für die Mapping-Pipeline (Mailbox → lokale KI → Entwurf). Zu große Payloads fallbacken per Zwischenablage-Kopie statt `mailto:` (Kürzungsrisiko bei Mail-Clients)

### Geändert
- Naming: „LOGA3 Downloads“/„Desktop-App“ überall einheitlich zu „LOGA3-Automation (PC)“ umbenannt
- Mapping-Vorschläge: `SPECIAL:*`-Einträge werden nicht mehr mit vorgeschlagen; `sendStructureFeedback` erwartet die fehlenden Schichten als Array
- `parsers-pdf.json`: personalisiertes Skip-Pattern entfernt — Repo-Policy: keine personenbezogenen Parser-Beispiele
- Schichten / Monatsübersicht: `sessionStorage` statt dauerhaftem localStorage; Legacy-PDF-DataURL-Cache entfernt
- Footer: „Lokale Daten löschen“; Datenschutz: Web vs. Mobile (kein AES im Browser)
- Pflege/Ärzte: ein Bereich **OP**, Rollen darunter (ATA / OTA / Anästhesie), je Rolle eine Mapping-Datei; leere/unvalidierte Rollen markiert
- Mehrpersonen-Codeplan: erkannte Namen nach dem Parse zur Auswahl anbieten (kein Mischen ohne Namenswahl)
- iOS-Upload: doppelten `pdfInput.click()` entfernt; Dateiname nach Auswahl anzeigen
- Cache: Nginx max. 1 Tag für JS/CSS; HTML/`sw.js` no-cache; Service Worker network-first (`spc-shell-v3`)

## 0.2.0 — 2026-08-02

Erster versionierter Stand nach dem Port wichtiger Mobile-Features auf die Web-App (`shift.fr4iser.com`).

### Hinzugefügt
- Mapping-Adapter `dutyCodes` ↔ `presets`; Bereiche **OP · ATA** und **OP · Anästhesie**
- Abteilungs-**Code-Grid**-PDF (aus Mobile gebündelt) + Feld **Mein Name**
- **Abrechnungsprüfung** (UI): Verdienstnachweis ↔ Dienste + AVR-Tarifprofile; Tarifstand / Quellen / Gewähr-Hinweis
- PWA-Grundlage: `manifest.webmanifest`, Service-Worker (Shell-Cache, keine PDFs)
- Bundle-Rebuild: `scripts/rebuild-port-bundles.sh` (Sibling `ShiftPlanConverter-Mobile`)
- Port-Plan: `docs/web-port-plan.md` / `.de.md`
- Fixture-Policy: `tests/fixtures/` + gitignore für private PDFs

### Geändert
- Nginx-CSP: `cdnjs.cloudflare.com` für pdf.js (+ Worker)
- LOGA3-Seite: Hinweis, dass Browser-iframe-Automation nicht vorgesehen ist
- Datenschutz DE/EN: AVR-Quellen, Stand, keine Gewähr
- Debug-HTML-Struktur (Container-Breite war durch kaputtes Markup gebrochen)

### Behoben
- pdf.js durch CSP blockiert → `pdfjsLib undefined`
- Codeplan-PDFs: klarere Hinweise bei falschem Mapping / fehlendem Namensfilter
- Abrechnungsprüfung: Diagnose „fehlende Schichten“ auf Deutsch und als Warnbox

### Hinweise
- OCR und in-App-LOGA bleiben Mobile/Desktop; Web = lokale PDFs
- JobRad / SV / Steuer: nur Ist aus Verdienstnachweis (kein Thomas-Nachbau)

## 0.1.0 — vor 2026-08-02

Unversionierte Web-Baseline: Zeitabrechnung-PDF → Preview → ICS / CSV / Google; Krankenhaus-Mappings (St. Elisabeth); LOGA3 als externes Desktop-Tool.
