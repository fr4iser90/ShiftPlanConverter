/**
 * api.js
 * Kapselt die Kommunikation nach außen (E-Mail-Feedback, Mapping-Vorschläge).
 *
 * Der Mail-Body enthält ein machine-lesbares JSON-Blöckchen zwischen den
 * Markern SHIFTPLAN-MAPPING-JSON, damit ein späterer Pipeline-Job
 * (Mailbox → lokale KI → Mapping-Entwurf) den Payload zuverlässig parsen kann.
 * Zu große Payloads gehen als Zwischenablage-Kopie statt mailto: die Übergabe
 * an externe Mail-Clients kann lange Bodies abschneiden.
 */

// Encodierte Obergrenze für mailto-URLs; darüber Clipboard-Fallback.
// Gemessen: ~621 Zeichen Basis + ~100 pro Schicht → deckt reale Mapping-Tabellen
// bis ~33 Codes per mailto (größtes bestehendes Mapping hat ~30).
export const MAILTO_MAX_URL_LENGTH = 4000;

const JSON_BLOCK_START = '--- SHIFTPLAN-MAPPING-JSON ---';
const JSON_BLOCK_END = '--- ENDE SHIFTPLAN-MAPPING-JSON ---';

function dutyCode(value) {
    return typeof value === 'object' && value !== null ? value.code : value;
}

function jsonBlock(payload) {
    return `${JSON_BLOCK_START}\n${JSON.stringify(payload)}\n${JSON_BLOCK_END}`;
}

/**
 * Baut Betreff + Body (mit JSON-Block) für einen Mapping-Vorschlag.
 * @param {string} hospital
 * @param {string} profession
 * @param {string} area
 * @param {Object<string, {code?: string, isValidated?: boolean}|string>} shiftTypes - SPECIAL:* wird verworfen
 * @returns {{ subject: string, body: string, payload: object }}
 */
export function buildMappingProposalPayload(hospital, profession, area, shiftTypes) {
    const shifts = Object.entries(shiftTypes || {})
        .filter(([key]) => !key.startsWith('SPECIAL:'))
        .map(([times, value]) => ({ times, code: dutyCode(value) }));

    const payload = {
        type: 'mapping-proposal',
        schema: 1,
        hospital: hospital || null,
        group: profession || null,
        area: area || null,
        shifts,
    };

    const readable = shifts.map((s) => `- ${s.code}: ${s.times}`).join('\n');
    const body = [
        'Hallo,',
        '',
        'ich möchte folgendes Schicht-Mapping für die Datenbank vorschlagen:',
        '',
        `Krankenhaus: ${hospital}`,
        `Berufsgruppe: ${profession}`,
        `Bereich: ${area}`,
        '',
        'VORGESCHLAGENE SCHICHTEN:',
        readable,
        '',
        jsonBlock(payload),
        '',
        'Viele Grüße',
    ].join('\n');

    return { subject: 'Neuer Schicht-Mapping Vorschlag [ShiftPlanConverter]', body, payload };
}

/**
 * Baut Betreff + Body für anonymisiertes Struktur-Feedback.
 * @param {string[]} missingShifts - Zeitspannen ohne Mapping, z. B. ["07:35-15:50"]
 * @returns {{ subject: string, body: string, payload: object }}
 */
export function buildStructureFeedbackPayload(hospital, profession, area, missingShifts, content) {
    const list = Array.isArray(missingShifts) ? missingShifts : [];

    const payload = {
        type: 'structure-feedback',
        schema: 1,
        hospital: hospital || null,
        group: profession || null,
        area: area || null,
        missingShifts: list,
    };

    const missingText = list.length
        ? `FEHLENDE SCHICHTEN:\n${list.map((s) => `- ${s}`).join('\n')}\n\n`
        : '';
    const body = [
        'Hallo,',
        '',
        `Krankenhaus: ${hospital}`,
        `Berufsgruppe: ${profession}`,
        `Bereich: ${area}`,
        '',
        missingText + 'hier ist die anonymisierte Struktur meines Dienstplans:',
        '',
        '---',
        content,
        '---',
        '',
        jsonBlock(payload),
    ].join('\n');

    return { subject: 'Dienstplan-Feedback [ShiftPlanConverter]', body, payload };
}

/** Encodierte mailto-URL bauen (reine Funktion, für Tests). */
export function buildMailtoUrl(email, subject, body) {
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Liefer-Entscheidung nach URL-Länge (reine Funktion, für Tests). */
export function pickDelivery(mailtoUrl) {
    return mailtoUrl.length <= MAILTO_MAX_URL_LENGTH ? 'mailto' : 'clipboard';
}

async function copyToClipboard(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch { /* Clipboard-API blockiert → Fallback */ }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

/**
 * Liefert Betreff + Body: mailto bei kurzer URL, sonst Zwischenablage-Kopie
 * mit Anleitung. Gibt den Liefer-Weg zurück ('mailto' | 'clipboard' | 'failed').
 */
export async function deliverMail(maintainerEmail, subject, body) {
    const mailtoUrl = buildMailtoUrl(maintainerEmail, subject, body);
    if (pickDelivery(mailtoUrl) === 'mailto') {
        window.location.href = mailtoUrl;
        return 'mailto';
    }

    const copied = await copyToClipboard(`An: ${maintainerEmail}\nBetreff: ${subject}\n\n${body}`);
    if (copied) {
        alert(
            `Der Vorschlag ist zu lang für eine automatische Mail und wurde in die Zwischenablage kopiert.\n\n` +
            `Bitte eine neue Mail an ${maintainerEmail} mit dem Betreff „${subject}“ öffnen und den Inhalt einfügen (Strg+V).`
        );
        return 'clipboard';
    }
    alert(
        `Der Vorschlag ist zu lang für eine automatische Mail, und Kopieren hat nicht geklappt.\n` +
        `Bitte melde dich manuell per Mail an ${maintainerEmail} (Betreff: ${subject}).`
    );
    return 'failed';
}

/**
 * Sendet anonymisiertes Struktur-Feedback an den Maintainer.
 * @param {string[]} missingShifts - Zeitspannen ohne Mapping
 */
export async function sendStructureFeedback(maintainerEmail, hospital, profession, area, missingShifts, content) {
    const { subject, body } = buildStructureFeedbackPayload(hospital, profession, area, missingShifts, content);
    return deliverMail(maintainerEmail, subject, body);
}

/**
 * Sendet einen Vorschlag für ein neues Schicht-Mapping an den Maintainer.
 */
export async function sendMappingProposal(maintainerEmail, hospital, profession, area, shiftTypes) {
    const { subject, body } = buildMappingProposalPayload(hospital, profession, area, shiftTypes);
    return deliverMail(maintainerEmail, subject, body);
}