import fs from 'node:fs'; import path from 'node:path';
const [curPath, specDir] = process.argv.slice(2);
const c = JSON.parse(fs.readFileSync(curPath, 'utf8'));
const K = Object.fromEntries(c.competencies.map(k => [k.id, k]));
const cur = new Set(), curRec = new Set();
for (const k of c.competencies) { for (const p of k.prereqs || []) cur.add(p + '>' + k.id); for (const p of k.recommended || []) curRec.add(p + '>' + k.id); }
const hard = new Set(), down = new Set(), rec = new Set();
for (const f of fs.readdirSync(specDir).filter(f => f.startsWith('prereqs-'))) {
  let sec = '';
  for (const l of fs.readFileSync(path.join(specDir, f), 'utf8').split('\n')) {
    if (l.startsWith('## HARD')) sec = 'H'; else if (l.startsWith('## DOWNGRADE')) sec = 'D'; else if (l.startsWith('## REC')) sec = 'R';
    const m = l.match(/^([A-Z]{2}-\d\d)>([A-Z]{2}-\d\d) \| (HARD|DOWNGRADE|REC)/); if (!m) continue;
    const e = m[1] + '>' + m[2]; ({ H: hard, D: down, R: rec })[sec]?.add(e);
  }
}
const removed = new Set(['AI-18>PM-17']);
for (const e of down) hard.delete(e);
const issues = [];
for (const e of cur) if (!hard.has(e) && !down.has(e) && !removed.has(e)) issues.push('current hard link with no record: ' + e);
for (const e of hard) if (!cur.has(e)) issues.push('HARD record for a link not in data: ' + e);
for (const e of curRec) if (!rec.has(e)) issues.push('recommended link with no benefit line: ' + e);
// final sequence check against map-final order
const PH = Object.fromEntries(c.competencies.map(k => [k.id, k.phase])); Object.assign(PH, { 'SF-03': 1, 'PM-13': 3, 'EV-13': 5 });
const ORDER = { 1: 'SF-04 SF-08 SF-05 PM-01 PM-05 PM-10 AI-01 AI-03 AI-06 SF-03 AI-08 EV-01 GV-01', 2: 'SF-02 PM-06 PM-07 PM-18 AI-02 AI-04 AI-07 AI-10 SF-01 PM-12 AI-12 AI-13 AI-17 AI-31 PM-22 AI-19 AI-20 SF-07 EV-14 EV-07 GV-03 GV-05', 3: 'PM-02 PM-09 PM-13 PM-14 AI-09 AI-11 AI-14 AI-16 AI-21 AI-22 AI-18 EV-03 PM-08 EV-04 EV-02 EV-05 EV-09 GV-02 GV-07 GV-09 GV-10', 4: 'PM-11 PM-21 AI-24 AI-23 AI-25 AI-26 EV-08 EV-10 EV-11 EV-17 GV-06 GV-11 GV-12 GV-15', 5: 'PM-16 PM-17 AI-27 AI-28 AI-29 GV-08 EV-13 EV-15 EV-16 GV-13 GV-14', 6: 'PM-04 PM-20 PM-19 AI-30 EV-12' };
const pos = {}; let i = 0; for (const ph of [1,2,3,4,5,6]) for (const id of ORDER[ph].split(' ')) pos[id] = i++;
const missing = c.competencies.map(k => k.id).filter(id => pos[id] === undefined);
const violations = [...hard].filter(e => { const [a, b] = e.split('>'); return pos[a] >= pos[b]; });
const out = [
  `Prerequisite spec validation`,
  `Current data: ${cur.size} hard, ${curRec.size} recommended`,
  `Final: ${hard.size} HARD, ${down.size} downgraded to recommended, ${removed.size} removed`,
  `Issues (${issues.length}):`, ...issues.map(x => '  - ' + x),
  `Map-final order: ${missing.length ? 'MISSING ' + missing.join(', ') : 'covers all ' + c.competencies.length}`,
  `Final HARD links that the Map-final order breaks (prerequisite shown at or after its dependent) (${violations.length}):`, ...violations.map(v => '  - ' + v + ` (phases ${PH[v.split('>')[0]]}→${PH[v.split('>')[1]]})`),
];
fs.writeFileSync(path.join(specDir, 'VALIDATION-prereqs.txt'), out.join('\n') + '\n'); console.log(out.join('\n'));
