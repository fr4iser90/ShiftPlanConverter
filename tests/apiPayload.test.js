/**
 * api.js Payload-Tests: JSON-Block-Format (Pipeline-Parser-Kontrakt)
 * und mailto/clipboard-Liefer-Entscheidung.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    buildMappingProposalPayload,
    buildStructureFeedbackPayload,
    buildMailtoUrl,
    pickDelivery,
    MAILTO_MAX_URL_LENGTH,
} from '../src/api.js';

const EMAIL = 'support@example.com';

function extractJsonBlock(body) {
    const m = body.match(/--- SHIFTPLAN-MAPPING-JSON ---\n([\s\S]*?)\n--- ENDE SHIFTPLAN-MAPPING-JSON ---/);
    assert.ok(m, 'JSON-Block muss zwischen den Markern im Body stehen');
    return JSON.parse(m[1]);
}

describe('buildMappingProposalPayload', () => {
    const shiftTypes = {
        '06:00-14:00': { code: 'F', isValidated: true },
        '13:30-21:30': 'S',
        'SPECIAL:URLAUB': { code: 'U', isValidated: true },
    };
    const { subject, body, payload } = buildMappingProposalPayload(
        'st-elisabeth-leipzig',
        'pflege',
        'station7',
        shiftTypes
    );

    it('baut den Payload im Pipeline-Format', () => {
        assert.equal(payload.type, 'mapping-proposal');
        assert.equal(payload.schema, 1);
        assert.equal(payload.hospital, 'st-elisabeth-leipzig');
        assert.equal(payload.group, 'pflege');
        assert.equal(payload.area, 'station7');
        // Strings werden entpackt, SPECIAL:* wird verworfen
        assert.deepEqual(payload.shifts, [
            { times: '06:00-14:00', code: 'F' },
            { times: '13:30-21:30', code: 'S' },
        ]);
    });

    it('enthält den JSON-Block maschinenlesbar im Body', () => {
        assert.deepEqual(extractJsonBlock(body), payload);
    });

    it('baut den lesbaren Teil und lässt SPECIAL:* raus', () => {
        assert.equal(subject, 'Neuer Schicht-Mapping Vorschlag [ShiftPlanConverter]');
        assert.match(body, /- F: 06:00-14:00/);
        assert.match(body, /- S: 13:30-21:30/);
        assert.doesNotMatch(body, /SPECIAL:URLAUB/);
    });

    it('ist für kleine Vorschläge per mailto Lieferbar', () => {
        assert.equal(pickDelivery(buildMailtoUrl(EMAIL, subject, body)), 'mailto');
    });
});

describe('buildStructureFeedbackPayload', () => {
    it('nimmt missingShifts als Array in den Payload auf', () => {
        const { subject, body, payload } = buildStructureFeedbackPayload(
            'st-elisabeth-leipzig',
            'aerzte',
            'op',
            ['07:35-15:50', '21:00-06:30'],
            'anonymisierte Strukturzeile'
        );

        assert.equal(subject, 'Dienstplan-Feedback [ShiftPlanConverter]');
        assert.equal(payload.type, 'structure-feedback');
        assert.deepEqual(payload.missingShifts, ['07:35-15:50', '21:00-06:30']);
        assert.match(body, /FEHLENDE SCHICHTEN:/);
        assert.match(body, /- 07:35-15:50/);
        assert.match(body, /anonymisierte Strukturzeile/);
        assert.deepEqual(extractJsonBlock(body), payload);
    });

    it('ist defensiv gegen Nicht-Array-Eingaben', () => {
        const { body, payload } = buildStructureFeedbackPayload(
            'st-elisabeth-leipzig',
            'pflege',
            'op',
            undefined,
            'text'
        );
        assert.deepEqual(payload.missingShifts, []);
        assert.doesNotMatch(body, /FEHLENDE SCHICHTEN:/);
    });
});

describe('pickDelivery — mailto/clipboard-Schwelle', () => {
    it('entscheidet an der Grenze', () => {
        assert.equal(pickDelivery('x'.repeat(MAILTO_MAX_URL_LENGTH)), 'mailto');
        assert.equal(pickDelivery('x'.repeat(MAILTO_MAX_URL_LENGTH + 1)), 'clipboard');
    });

    function bigShiftTypes(n) {
        const shiftTypes = {};
        for (let i = 0; i < n; i++) {
            const start = String(6 + Math.floor(i / 6)).padStart(2, '0');
            const end = String(14 + (i % 6)).padStart(2, '0');
            shiftTypes[`${start}:00-${end}:30`] = { code: `C${i}`, isValidated: true };
        }
        return shiftTypes;
    }

    it('reales Voll-Mapping (~30 Schichten) geht noch per mailto', () => {
        // Gemessen: ~621 Basis + ~100 encodierte Zeichen pro Schicht.
        const { subject, body } = buildMappingProposalPayload(
            'st-elisabeth-leipzig',
            'pflege',
            'station7',
            bigShiftTypes(30)
        );
        const url = buildMailtoUrl(EMAIL, subject, body);
        assert.ok(url.length < MAILTO_MAX_URL_LENGTH, `URL zu lang: ${url.length}`);
        assert.equal(pickDelivery(url), 'mailto');
    });

    it('Groß-Mapping (>33 Schichten) kippt auf clipboard — Payload bleibt parsebar', () => {
        const { subject, body } = buildMappingProposalPayload(
            'st-elisabeth-leipzig',
            'pflege',
            'station7',
            bigShiftTypes(40)
        );
        const url = buildMailtoUrl(EMAIL, subject, body);
        assert.ok(url.length > MAILTO_MAX_URL_LENGTH, 'sollte die Schwelle sprengen');
        assert.equal(pickDelivery(url), 'clipboard');
        assert.equal(extractJsonBlock(body).shifts.length, 40);
    });
});