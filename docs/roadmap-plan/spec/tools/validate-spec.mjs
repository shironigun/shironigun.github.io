import fs from 'node:fs'; import path from 'node:path';
const [curPath, specDir] = process.argv.slice(2);
const c = JSON.parse(fs.readFileSync(curPath, 'utf8'));
const resIds = new Set(c.resources.map(r => r.id));
const comps = c.competencies.map(k => k.id);
const RANK = { START: 0, PRACTISE: 1, DEEPEN: 2, REFERENCE: 3 };
const lines = [];
for (const f of fs.readdirSync(specDir).filter(f => f.startsWith('seq-'))) {
  let section = 'main';
  for (const raw of fs.readFileSync(path.join(specDir, f), 'utf8').split('\n')) {
    const l = raw.trim();
    if (l.startsWith('## START RESOLUTION')) { section = 'override'; continue; }
    if (l.startsWith('## ')) { section = 'other'; continue; }
    if (!/^(SF|PM|AI|EV|GV)-\d\d \| \d+ \| (START|PRACTISE|DEEPEN|REFERENCE) \|/.test(l)) continue;
    const p = l.split(' | ');
    lines.push({ f, section, comp: p[0], order: +p[1], pos: p[2], res: p[3].replace(/^NEW:/, ''), isNew: p[3].startsWith('NEW:'), visual: p[6] === 'Y' });
  }
}
// apply PM START overrides: replace START; displaced old START takes new START's former slot
const byComp = {};
for (const x of lines.filter(x => x.section === 'main' && x.f !== 'seq-visuals-addendum.txt')) (byComp[x.comp] ||= []).push(x);
for (const o of lines.filter(x => x.section === 'override')) {
  const list = byComp[o.comp]; const oldStart = list.find(x => x.pos === 'START');
  if (oldStart.res === o.res) continue;
  const slot = list.find(x => x.res === o.res);
  if (slot) { slot.res = oldStart.res; slot.isNew = oldStart.isNew; slot.visual = oldStart.visual; }
  oldStart.res = o.res; oldStart.isNew = o.isNew; oldStart.visual = o.visual;
}
// Visual addendum: update an existing placement (same comp + resource) or insert a new one
for (const a of lines.filter(x => x.f === 'seq-visuals-addendum.txt')) {
  const list = (byComp[a.comp] ||= []);
  const hit = list.find(x => x.res === a.res && x.f !== a.f);
  if (hit) { hit.visual = hit.visual || a.visual; continue; }
  list.push(a);
}
for (const k in byComp) byComp[k] = byComp[k].filter((x, i, arr) => x.f !== 'seq-visuals-addendum.txt' || arr.indexOf(x) === i);
// SF-01 fix: sort by rank keeping relative order
for (const k in byComp) byComp[k].sort((a, b) => RANK[a.pos] - RANK[b.pos] || a.order - b.order);
const problems = []; const totals = { START: 0, PRACTISE: 0, DEEPEN: 0, REFERENCE: 0 };
const NA = new Set(['PM-05', 'PM-10', 'PM-11', 'PM-17', 'AI-02', 'EV-07', 'EV-12', 'EV-13', 'EV-17', 'GV-13']);
const noVisual = []; const newRes = new Set();
for (const id of comps) {
  const list = byComp[id];
  if (!list) { problems.push(`${id}: MISSING from spec`); continue; }
  const starts = list.filter(x => x.pos === 'START').length;
  if (starts !== 1) problems.push(`${id}: ${starts} START lines`);
  const seen = new Set();
  for (const x of list) {
    totals[x.pos]++;
    if (x.isNew) newRes.add(x.res); else if (!resIds.has(x.res)) problems.push(`${id}: unknown resource id "${x.res}"`);
    const key = x.res + '|' + x.pos; if (seen.has(x.res) && !['seeing-theory','3b1b-probability-lessons'].includes(x.res)) problems.push(`${id}: "${x.res}" appears twice`); seen.add(x.res);
  }
  if (!list.some(x => x.visual) && !NA.has(id)) noVisual.push(id);
}
const extra = Object.keys(byComp).filter(k => !comps.includes(k));
const out = [
  `Spec validation, ${new Date().toISOString().slice(0, 10)}`,
  `Competencies in data: ${comps.length}; in spec: ${Object.keys(byComp).length}${extra.length ? ' (extra: ' + extra.join(', ') + ')' : ''}`,
  `Placements: ${Object.values(totals).reduce((a, b) => a + b, 0)} (START ${totals.START}, PRACTISE ${totals.PRACTISE}, DEEPEN ${totals.DEEPEN}, REFERENCE ${totals.REFERENCE})`,
  `Learn-counting placements (START+PRACTISE): ${totals.START + totals.PRACTISE}`,
  `NEW resources (${newRes.size}): ${[...newRes].join(', ')}`,
  `Competencies with no visual and not recorded "visual not applicable" (${noVisual.length}): ${noVisual.join(', ') || 'none'}`,
  `Problems (${problems.length}):`, ...problems.map(p => '  - ' + p),
];
fs.writeFileSync(path.join(specDir, 'VALIDATION.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
