// What the search palette finds (moved here from SearchPalette.jsx's results memo, Plan A Task 11). Pure: the curriculum
// and the learner's focus go in, a list of results comes out. The text searched for a challenge is its id, title, domain
// and type only: never its brief, rubric, materials or reference, so no reference finding can reach the index (CH-V2).
// The helpers pillarName and costLabel come from ui.jsx, which this file cannot import (it must run under Node).

const GROUP_ORDER = ['Competencies', 'Topics, skills and tools', 'Projects', 'Practice challenges', 'Resources'];

export const challengeSearchText = (c) => `${c.id} ${c.title} ${c.domain} ${c.type}`;

export function searchResults({ idx, progress, q, pillarName, costLabel, limit = 60 }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (text) => words.every((w) => text.toLowerCase().includes(w));
  if (!words.length) {
    return progress.focus.map((id) => ({ kind: 'c', id, group: 'Your focus', title: idx.byId.get(id).title, sub: `${id} · ${pillarName(idx, idx.byId.get(id).pillar)}` }));
  }
  const out = [];
  for (const c of idx.competencies) {
    if (hit(`${c.id} ${c.title} ${c.group}`)) out.push({ kind: 'c', id: c.id, group: 'Competencies', title: c.title, sub: `${c.id} · ${pillarName(idx, c.pillar)} · Phase ${c.phase}` });
  }
  for (const t of idx.topicById.values()) {
    if (hit(t.t)) out.push({ kind: 't', id: t.id, group: 'Topics, skills and tools', title: t.t, sub: `${!t.type || t.type === 'concept' ? 'Topic' : t.type[0].toUpperCase() + t.type.slice(1)} in ${idx.byId.get(t.comp).title}` });
  }
  for (const p of idx.projects) if (hit(`${p.id} ${p.name} ${p.summary}`)) out.push({ kind: 'p', id: p.id, group: 'Projects', title: p.name, sub: p.kind === 'mini' ? `Mini-project · Phase ${p.phase}` : `Project ${p.id.slice(1)} · Phase ${p.phase}` });
  // Empty while the practice content is switched off, so nothing here appears or breaks.
  for (const c of idx.challenges || []) if (hit(challengeSearchText(c))) out.push({ kind: 'h', id: c.id, group: 'Practice challenges', title: c.title, sub: `${c.id} · ${c.type === 'defence' ? 'Defence' : 'Diagnostic'} · ${c.minutes} min` });
  for (const r of idx.resources) if (hit(`${r.title} ${r.provider}`)) out.push({ kind: 'r', id: r.id, group: 'Resources', title: r.title, sub: `${r.provider} · ${costLabel(r)}` });
  return out.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group)).slice(0, limit);
}
