# Changelog

English. German: [CHANGELOG.md](./CHANGELOG.md)

Based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Version in [`src/version.json`](./src/version.json) (also shown in the web app footer).

## 0.3.0 — 2026-12-14

### Added
- Maintenance/stability notice (README, help modal, footer): no public LOGA API — the converter reads LOGA3's PDF export format, so LOGA changes can break detection; maintained by Patrick Böhme, AI-assisted via locally hosted AI (no data to third parties)
- Fail-loud on unknown PDF format: explicit hint ("no known LOGA timesheet format recognized") + feedback path instead of a silent "no entries" message; the message is now also shown in the preview
- Fixture tests for the timesheet parser: `tests/fixtures/zeitabrechnung-anonym.txt` + `tests/parserZeitabrechnung.test.js`
- Mapping proposals & structure feedback: machine-readable JSON block (marker `SHIFTPLAN-MAPPING-JSON`) in the mail body — basis for the mapping pipeline (mailbox → local AI → draft). Oversized payloads fall back to a clipboard copy instead of `mailto:` (truncation risk in mail clients)

### Changed
- Naming: “LOGA3 Downloads”/“Desktop-App” consistently renamed to “LOGA3-Automation (PC)” across all pages
- Mapping proposals: `SPECIAL:*` entries are no longer included; `sendStructureFeedback` now expects missing shifts as an array
- `parsers-pdf.json`: removed a personalized skip pattern — repo policy: no personal parser examples
- Shifts / month summary: `sessionStorage` instead of long-lived localStorage; removed legacy full-PDF data-URL cache
- Footer: “Clear local data”; privacy: web vs mobile (no AES in the browser)
- Nursing/medics: one area **OP** with roles beneath (ATA / OTA / anaesthesia), one mapping file per role; empty/unvalidated roles marked
- Multi-person code plan: recognized names offered for selection after parsing (no mixing without a name choice)
- iOS upload: removed duplicate `pdfInput.click()`; show file name after selection
- Cache: Nginx max. 1 day for JS/CSS; HTML/`sw.js` no-cache; service worker network-first (`spc-shell-v3`)

## 0.2.0 — 2026-08-02

First versioned release after porting key Mobile features to the web app (`shift.fr4iser.com`).

### Added
- Mapping adapter `dutyCodes` ↔ `presets`; areas **OP · ATA** and **OP · Anaesthesia**
- Department **code-grid** PDF parsing (bundled from Mobile) + **My name** filter
- **Payroll check** UI (Abrechnungsprüfung): payslip ↔ shifts + AVR tariff profiles; tariff as-of / sources / disclaimer
- PWA basics: `manifest.webmanifest`, service worker (shell cache only, no PDFs)
- Bundle rebuild: `scripts/rebuild-port-bundles.sh` (sibling `ShiftPlanConverter-Mobile`)
- Port plan: `docs/web-port-plan.md` / `.de.md`
- Fixture policy: `tests/fixtures/` + gitignore for private PDFs

### Changed
- Nginx CSP: allow `cdnjs.cloudflare.com` for pdf.js (+ worker)
- LOGA3 page: note that browser iframe automation is not supported
- Privacy DE/EN: AVR sources, as-of, no warranty
- Fixed debug HTML structure (broken markup had escaped the max-width container)

### Fixed
- pdf.js blocked by CSP → `pdfjsLib undefined`
- Clearer hints for code-grid PDFs with wrong mapping / name filter
- Payroll check: “missing shifts” diagnostic in German + warning banner

### Notes
- OCR and in-app LOGA stay on Mobile/Desktop; web = local PDFs
- JobRad / social/tax lines: Ist from payslip only (no Thomas-style rebuild)

## 0.1.0 — before 2026-08-02

Unversioned web baseline: time-settlement PDF → preview → ICS / CSV / Google; hospital mappings (St. Elisabeth); LOGA3 as external desktop tool.
