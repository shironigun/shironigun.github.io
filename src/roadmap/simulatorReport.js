// The simulator report header (Plan A, Task 10; the format is Plan B, Task 8). The learner pastes the five-line header
// block of the report the simulator kit gives them. This site checks the SHAPE of that block and nothing else: it cannot
// check the report's contents or any signature, and it says so wherever it shows the result.
//
//   opskit-report/1
//   run: <runId>
//   kit: <kitVersion>
//   variant: <variant>
//   report_sha256: <64 hex>
//
// Pure functions (no storage, no DOM), so the screen, the store's sanitize and the tests use the same rules.

export const REPORT_FORMAT = 'opskit-report/1';
export const REPORT_VARIANTS = ['Externally sealed', 'Unproctored', 'honour system'];
const RUN_ID = /^[a-z0-9-]{8,40}$/;
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const SHA256 = /^[0-9a-fA-F]{64}$/;
const MAX_HEADER_CHARS = 2000; // only the top of a pasted report is read

// The stored shape, or null when anything is off (used by sanitize, so a hand-edited file cannot store a bad one).
export function cleanEvidenceRun(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { runId, kitVersion, variant, reportHash } = raw;
  if (typeof runId !== 'string' || !RUN_ID.test(runId)) return null;
  if (typeof kitVersion !== 'string' || !SEMVER.test(kitVersion)) return null;
  if (!REPORT_VARIANTS.includes(variant)) return null;
  if (typeof reportHash !== 'string' || !SHA256.test(reportHash)) return null;
  return { runId, kitVersion, variant, reportHash: reportHash.toLowerCase() };
}

// Read a pasted header. Returns { ok: true, run } or { ok: false, reason }.
export function parseReportHeader(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'Paste the header block of the simulator report first.' };
  const lines = text.slice(0, MAX_HEADER_CHARS).split(/\r?\n/).map((l) => l.trim());
  let i = lines.findIndex((l) => l !== '');
  if (lines[i] !== REPORT_FORMAT) return { ok: false, reason: `The first line must be "${REPORT_FORMAT}".` };
  const found = {};
  for (i += 1; i < lines.length && lines[i] !== ''; i += 1) { // the header block ends at the first blank line
    const m = lines[i].match(/^([a-z0-9_]+):\s*(.*)$/);
    if (!m) return { ok: false, reason: `This line is not "name: value": ${lines[i].slice(0, 60)}` };
    if (m[1] in found) return { ok: false, reason: `"${m[1]}" appears twice.` };
    found[m[1]] = m[2].trim();
  }
  for (const k of ['run', 'kit', 'variant', 'report_sha256']) if (!(k in found)) return { ok: false, reason: `The "${k}:" line is missing.` };
  if (!RUN_ID.test(found.run)) return { ok: false, reason: 'The run id must be 8 to 40 characters: lower-case letters, digits and hyphens.' };
  if (!SEMVER.test(found.kit)) return { ok: false, reason: 'The kit version must look like 1.2.3.' };
  if (!REPORT_VARIANTS.includes(found.variant)) return { ok: false, reason: `The variant must be one of: ${REPORT_VARIANTS.join(', ')}.` };
  if (!SHA256.test(found.report_sha256)) return { ok: false, reason: 'The report hash must be 64 hexadecimal characters.' };
  return { ok: true, run: { runId: found.run, kitVersion: found.kit, variant: found.variant, reportHash: found.report_sha256.toLowerCase() } };
}

// Exactly what the site says about a pasted report. It never says more than the pasted text states.
export const reportStatement = (run) => `Pasted simulator report states: ${run.variant} (run ${run.runId}, kit ${run.kitVersion}). This site does not verify the report or its signatures.`;
