import { useSyncExternalStore } from 'react';
import { STATUS_ORDER, PROJECT_STATUSES } from './logic';

// The learner's progress lives only in this browser (his decision, 9 Dec 2026): it never
// enters the repository or the site bundle. Export and import move it between devices.

const KEY = 'roadmap-progress';
const SCHEMA = 1;

const empty = () => ({ schema: SCHEMA, curriculum: null, comps: {}, resources: {}, projects: {}, focus: [], baseline: {}, prefs: { dls: 'selective', layout: 'canvas' }, archived: {}, updated: null });

const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');

// Accept only known shapes, so a hand-edited or old file can never put the app in a bad state.
export function sanitize(raw, cur) {
  const out = empty();
  if (!raw || typeof raw !== 'object') return out;
  const compIds = new Set(cur.competencies.map((c) => c.id));
  const resIds = new Set(cur.resources.map((r) => r.id));
  const projIds = new Set(cur.projects.map((p) => p.id));
  for (const [id, e] of Object.entries(raw.comps || {})) {
    if (!e || typeof e !== 'object') continue;
    const entry = {
      status: STATUS_ORDER.includes(e.status) ? e.status : 'not-started',
      criteria: Object.fromEntries(Object.entries(e.criteria || {}).filter(([, v]) => v === true)),
      evidence: str(e.evidence),
      notes: str(e.notes, 8000),
      validatedBy: str(e.validatedBy, 200),
      updated: str(e.updated, 40),
    };
    // Competencies removed from a later curriculum are kept aside, never deleted.
    if (compIds.has(id)) out.comps[id] = entry; else out.archived[id] = entry;
  }
  for (const [id, e] of Object.entries(raw.archived || {})) if (!out.comps[id] && !compIds.has(id)) out.archived[id] = e;
  for (const [id, v] of Object.entries(raw.resources || {})) if (resIds.has(id) && v === true) out.resources[id] = true;
  for (const [id, e] of Object.entries(raw.projects || {})) {
    if (!projIds.has(id) || !e) continue;
    out.projects[id] = {
      status: PROJECT_STATUSES.includes(e.status) ? e.status : 'not-started',
      deliverables: Object.fromEntries(Object.entries(e.deliverables || {}).filter(([, v]) => v === true)),
      link: str(e.link),
      validatedBy: str(e.validatedBy, 200),
    };
  }
  out.focus = Array.isArray(raw.focus) ? raw.focus.filter((id) => compIds.has(id)).slice(0, 3) : [];
  for (const [id, v] of Object.entries(raw.baseline || {})) if (compIds.has(id) && [0, 1, 2, 3, 4].includes(v)) out.baseline[id] = v;
  out.prefs.dls = raw.prefs?.dls === 'full' ? 'full' : 'selective';
  out.prefs.layout = raw.prefs?.layout === 'grid' ? 'grid' : 'canvas';
  out.prefs.deps = raw.prefs?.deps !== false;
  out.prefs.topics = raw.prefs?.topics !== false;
  out.curriculum = cur.meta.version;
  out.updated = str(raw.updated, 40) || null;
  return out;
}

let cur = null;
let state = empty();
const listeners = new Set();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function initStore(curriculum) {
  if (cur) return;
  cur = curriculum;
  state = sanitize(load(), cur);
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = sanitize(load(), cur);
    listeners.forEach((l) => l());
  });
}

export function update(fn) {
  const next = structuredClone(state);
  fn(next);
  next.updated = new Date().toISOString();
  state = next;
  save();
  listeners.forEach((l) => l());
}

export function useProgress() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
  );
}

export function exportProgress() {
  const blob = new Blob([JSON.stringify({ ...state, exported: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `roadmap-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importProgress(file) {
  const text = await file.text();
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  if (!raw || typeof raw !== 'object' || !raw.comps) throw new Error('That file is not a roadmap progress export.');
  const next = sanitize(raw, cur);
  state = { ...next, updated: new Date().toISOString() };
  save();
  listeners.forEach((l) => l());
  return Object.keys(next.comps).length;
}

export function resetProgress() {
  state = { ...empty(), curriculum: cur.meta.version };
  save();
  listeners.forEach((l) => l());
}
