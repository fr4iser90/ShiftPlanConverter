/**
 * Zeitabrechnungs-Parser (St. Elisabeth) + Fail-loud-Verhalten von parseTimeSheet.
 * Fixture ist anonymisiert (Policy: tests/fixtures/README.md) — keine echten Personendaten.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseStElisabeth } from '../krankenhaeuser/st-elisabeth-leipzig/parser.js';
import { parseTimeSheet } from '../src/convert.js';

const fixturesDir = dirname(fileURLToPath(import.meta.url)) + '/fixtures';
const zeitabrechnungText = readFileSync(join(fixturesDir, 'zeitabrechnung-anonym.txt'), 'utf8');

const testMapping = {
    presets: {
        standard: {
            '07:35-15:50': { code: 'F', isValidated: true },
            '13:30-21:30': { code: 'S', isValidated: true },
            '21:00-06:30': { code: 'N', isValidated: true },
        },
    },
};

describe('parseStElisabeth (Fixture: anonymisierte Zeitabrechnung)', () => {
    const parsed = parseStElisabeth(zeitabrechnungText);

    it('erkennt Monat und Jahr', () => {
        assert.equal(parsed.year, '2026');
        assert.equal(parsed.month, '03');
    });

    it('erkennt Schichten mit Zeiten und Tagesdetails', () => {
        const work = parsed.mainEntries.filter((e) => e.isWork);
        assert.equal(work.length, 4);

        const first = work[0];
        assert.equal(first.date, '2026-03-01');
        assert.equal(first.start, '07:35');
        assert.equal(first.end, '15:50');
        assert.equal(first.pause, '0,75');
        assert.equal(first.ist, '8,25');
        assert.equal(first.azkDaily, '+0,25');
    });

    it('erkennt Ganztageseinträge (Urlaub, Krank, Feiertag)', () => {
        const allDay = parsed.mainEntries.filter((e) => e.allDay);
        const types = allDay.map((e) => e.type).sort();
        assert.deepEqual(types, ['FEIERTAG', 'KRANK', 'URLAUB', 'URLAUB']);
    });

    it('erkennt Bereitschaftsdienste im eigenen Abschnitt', () => {
        assert.equal(parsed.bereitschaftEntries.length, 2);
        assert.equal(parsed.bereitschaftEntries[0].date, '2026-03-15');
        assert.equal(parsed.bereitschaftEntries[0].start, '11:30');
        assert.equal(parsed.bereitschaftEntries[0].end, '20:00');
    });

    it('liest die Monatsübersicht (Übertrag, Periode, Bereitschaft)', () => {
        assert.equal(parsed.summaries.length, 1);
        const s = parsed.summary;
        assert.equal(s.uebertragVormonat, '+12,50');
        assert.equal(s.uebertragFolgemonat, '-3,25');
        assert.equal(s.periodeIst, '148,75');
        assert.equal(s.periodeSaldo, '-3,25');
        assert.equal(s.bereitschaftAuszahlung, '+7,20');
        assert.equal(s.bereitschaftAzk, '+2,00');
    });
});

describe('parseTimeSheet — Mapping + Fail-loud', () => {
    it('bildet Fixture-Zeiten über das Mapping auf Codes ab', () => {
        const result = parseTimeSheet(
            zeitabrechnungText,
            'pflege',
            'op',
            'standard',
            testMapping,
            parseStElisabeth,
            {}
        );

        assert.equal(result.source, 'zeitabrechnung');
        // 4 Schichten + 4 Ganztage + 2 Bereitschaft
        assert.equal(result.entries.length, 10);

        const byDate = new Map(result.entries.map((e) => [e.date, e]));
        assert.equal(byDate.get('2026-03-01').type, 'F');
        assert.equal(byDate.get('2026-03-05').type, 'S');
        assert.equal(byDate.get('2026-03-09').type, 'N');

        const types = result.entries.map((e) => e.type);
        assert.ok(types.includes('URLAUB'));
        assert.ok(types.includes('KRANK'));
        assert.ok(types.includes('FEIERTAG'));
        assert.ok(types.some((t) => String(t).startsWith('BEREIT_')));
    });

    it('gibt bei unbekanntem PDF-Format einen Hinweis statt stiller Leerliste', () => {
        const result = parseTimeSheet(
            'Dieses PDF hat ein komplett unbekanntes Format ohne LOGA-Struktur.',
            'pflege',
            'op',
            'standard',
            testMapping,
            parseStElisabeth,
            {}
        );

        assert.equal(result.entries.length, 0);
        assert.equal(result.source, 'zeitabrechnung');
        assert.ok(result.hint, 'Fail-loud: Hinweis muss gesetzt sein');
        assert.match(result.hint, /Kein bekanntes LOGA-Zeitabrechnungs-Format/);
        assert.match(result.hint, /anonymisieren/);
    });
});