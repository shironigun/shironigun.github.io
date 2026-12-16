// Full-fidelity reader for the spec's resource sequences (all eight columns), the START RESOLUTION block, the visual addendum, the
// REMOVED blocks and the NEW resource lines, and the final placements per competency. Read-only. Used by scripts/roadmap-apply-spec.mjs
// (the generator) and by the T-APPLY checks; scripts/lib/spec-parse.mjs keeps the lighter view the Batch 1 checks use.
import fs from 'node:fs';
import path from 'node:path';

const SPEC = 'docs/roadmap-plan/spec';
const PLACEMENT = /^(SF|PM|AI|EV|GV)-\d\d \| \d+ \| (START|PRACTISE|DEEPEN|REFERENCE) \|/;
const BAND = { START: 0, PRACTISE: 1, DEEPEN: 2, REFERENCE: 3 };

export function parseSequences(root) {
  const dir = path.join(root, SPEC);
  const main = [], override = [], addendum = [], removed = [], newDefs = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('seq-')).sort()) {
    let section = 'main';
    fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).forEach((raw, i) => {
      const l = raw.trim(); const at = { file: `${SPEC}/${f}`, line: i + 1 };
      if (l.startsWith('## REMOVED')) { section = 'removed'; return; }
      if (l.startsWith('## NEW')) { section = 'new'; return; }
      if (l.startsWith('## START RESOLUTION')) { section = 'override'; return; }
      if (l.startsWith('## ')) { section = 'other'; return; }
      if (section === 'removed' && /^[A-Z]{2}-\d\d(, [A-Z]{2}-\d\d)* \| /.test(l)) { const p = l.split(' | '); removed.push({ ...at, comps: p[0].split(/,\s*/), ids: p[1].split(/,\s*/), why: p.slice(2).join(' | ') }); return; }
      if (section === 'new' && l.startsWith('NEW:')) { const p = l.split(' | '); newDefs.push({ ...at, id: p[0].slice(4), title: p[1], provider: p[2], url: p[3], type: p[4], cost: p[5], note: p[6] }); return; }
      if (!PLACEMENT.test(l)) return;
      const p = l.split(' | ');
      const base = { ...at, comp: p[0], order: +p[1], pos: p[2], res: p[3].replace(/^NEW:/, ''), isNew: p[3].startsWith('NEW:') };
      if (section === 'override') override.push({ ...base, section: p[4], visual: p[6] === 'Y', change: p[7] });
      else if (section === 'main') (f === 'seq-visuals-addendum.txt' ? addendum : main).push({ ...base, scope: p[4], purpose: p[5], visual: p[6] === 'Y', change: p[7] });
    });
  }
  return { main, override, addendum, removed, newDefs };
}

// The final placements of every competency: (1) the START RESOLUTION swaps, (2) the visual addendum, (3) band order (START, PRACTISE,
// DEEPEN, REFERENCE) keeping file order inside a band, (4) renumbered 1..n. A line that is commented out (owner decision 4) is not read.
export function finalPlacements(s) {
  const by = {}; const log = [];
  for (const x of s.main) (by[x.comp] ||= []).push({ ...x, src: 'seq' });
  for (const o of s.override) {
    const list = by[o.comp]; const oldStart = list.find((x) => x.pos === 'START');
    if (oldStart.res === o.res) { log.push({ comp: o.comp, kind: 'kept', res: o.res }); continue; }
    const slot = list.find((x) => x.res === o.res);
    if (!slot) throw new Error(`START RESOLUTION ${o.comp} ${o.res}: no placement to swap with`);
    // The two lines swap resource, scope, purpose, visual and flags; positions and orders stay where they are. The text travels with the resource.
    const keep = ['res', 'isNew', 'scope', 'purpose', 'visual', 'change', 'file', 'line'];
    const a = Object.fromEntries(keep.map((k) => [k, oldStart[k]])), b = Object.fromEntries(keep.map((k) => [k, slot[k]]));
    Object.assign(oldStart, b, { src: 'swap-start', overrideScope: o.section }); Object.assign(slot, a, { src: 'swap-displaced' });
    log.push({ comp: o.comp, kind: 'swapped', newStart: o.res, displaced: a.res, slotPos: slot.pos });
  }
  for (const a of s.addendum) {
    const list = by[a.comp]; const hit = list.find((x) => x.res === a.res);
    if (hit) { hit.visual = hit.visual || a.visual; hit.addendum = { line: a.line, scope: a.scope, purpose: a.purpose, sectionUpdated: /section updated/.test(a.change) }; log.push({ comp: a.comp, kind: 'addendum-update', res: a.res }); continue; }
    const at = list.filter((x) => BAND[x.pos] <= BAND[a.pos]); const idx = list.indexOf(at[at.length - 1]) + 1;
    list.splice(idx, 0, { ...a, src: 'addendum-new' }); log.push({ comp: a.comp, kind: 'addendum-new', res: a.res });
  }
  for (const k in by) { by[k].forEach((x, i) => { x.seq = i + 1; }); by[k].sort((a, b) => BAND[a.pos] - BAND[b.pos] || a.seq - b.seq); by[k].forEach((x, i) => { x.n = i + 1; }); }
  return { by, log };
}
