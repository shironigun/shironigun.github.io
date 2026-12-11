import { useSyncExternalStore } from 'react';
import { STATUS_ORDER, PROJECT_STATUSES, enforceWrite, indexCurriculum, isHeld, pillarProgress, satisfied } from './logic';

// The learner's progress lives in this browser (his decision, 9 Dec 2026): it never enters the repository or
// the site bundle. Export and import move it between devices, and since 12 Dec 2026 he can also sync it to a
// secret gist on his own GitHub account (sync.js); the token for that never enters this progress.

const KEY = 'roadmap-progress';
const SCHEMA = 2;
const PILLARS = ['SF', 'PM', 'AI', 'EV', 'GV'];

const empty = () => ({
  schema: SCHEMA,
  curriculum: null,
  comps: {},
  resources: {},
  topics: {},
  projects: {},
  focus: [],
  sessions: [],
  pillarBaseline: {},
  prefs: { dls: 'selective', layout: 'canvas', deps: true, topicMode: 'branches', helpSeen: false, path: 'all', detail: {}, resView: 'map', projView: 'line', rungView: 'map', zoomDock: false },
  meta: { onboarded: false, weeklyHours: 15, lastExported: null },
  archived: {},
  ladder: { target: null, show: {} },
  updated: null,
});

const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const iso = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v.slice(0, 40) : null);
const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

// Accept only known shapes, so a hand-edited or old file can never put the app in a bad state.
export function sanitize(raw, cur) {
  const out = empty();
  if (!raw || typeof raw !== 'object') return out;
  const compIds = new Set(cur.competencies.map((c) => c.id));
  const resIds = new Set(cur.resources.map((r) => r.id));
  const projIds = new Set(cur.projects.map((p) => p.id));
  // v1.3 merged EV-06 (quality dimensions) into EV-03; the 10 Dec 2026 re-audit merged SF-06, GV-16 and GV-04.
  // Keep their notes and evidence in the competency that absorbed them.
  const MERGED = { 'EV-06': 'EV-03', 'SF-06': 'PM-14', 'GV-16': 'GV-07', 'GV-04': 'GV-08' };
  raw = { ...raw, comps: { ...(raw.comps || {}) } };
  for (const [from, to] of Object.entries(MERGED)) {
    const old = raw.comps[from];
    if (!old || compIds.has(from) || !compIds.has(to)) continue;
    const into = { ...(raw.comps[to] || {}) };
    const carry = [old.notes, old.evidence].filter((x) => typeof x === 'string' && x.trim()).join('\n');
    if (carry) into.notes = [into.notes, `From ${from} (merged into ${to}):\n${carry}`].filter(Boolean).join('\n\n');
    raw.comps[to] = into;
    delete raw.comps[from];
  }
  for (const [id, e] of Object.entries(raw.comps || {})) {
    if (!e || typeof e !== 'object') continue;
    const entry = {
      status: STATUS_ORDER.includes(e.status) ? e.status : 'not-started',
      criteria: Object.fromEntries(Object.entries(e.criteria || {}).filter(([, v]) => v === true)),
      exercise: e.exercise === true,
      learned: e.learned === true,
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
  const topicIds = new Set();
  const walk = (list) => { for (const n of list || []) { if (n.id) topicIds.add(n.id); walk(n.kids); } };
  cur.competencies.forEach((c) => walk(c.tree));
  for (const [id, v] of Object.entries(raw.topics || {})) if ((v === true || v === 'learning' || v === 'skip') && topicIds.has(id)) out.topics[id] = v;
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
  const refs = new Set([...compIds, ...projIds]);
  out.sessions = (Array.isArray(raw.sessions) ? raw.sessions : [])
    .filter((x) => x && day(x.date) && Number.isFinite(x.minutes) && x.minutes > 0 && x.minutes <= 24 * 60 && refs.has(x.ref))
    .map((x) => ({ id: str(x.id, 40) || Math.random().toString(36).slice(2), date: x.date, minutes: Math.round(x.minutes), note: str(x.note, 500), ref: x.ref }))
    .slice(-5000);
  for (const p of PILLARS) if ([0, 1, 2].includes(raw.pillarBaseline?.[p])) out.pillarBaseline[p] = raw.pillarBaseline[p];
  out.prefs.dls = raw.prefs?.dls === 'full' ? 'full' : 'selective';
  out.prefs.layout = raw.prefs?.layout === 'grid' ? 'grid' : 'canvas';
  out.prefs.deps = raw.prefs?.deps !== false;
  out.prefs.topicMode = ['branches', 'inline', 'hidden'].includes(raw.prefs?.topicMode) ? raw.prefs.topicMode : 'branches';
  out.prefs.helpSeen = raw.prefs?.helpSeen === true;
  out.prefs.resView = raw.prefs?.resView === 'table' ? 'table' : 'map';
  out.prefs.projView = raw.prefs?.projView === 'board' ? 'board' : 'line';
  out.prefs.rungView = raw.prefs?.rungView === 'list' ? 'list' : 'map';
  out.prefs.zoomDock = raw.prefs?.zoomDock === true; // the zoom bar in the side panel, on every map
  out.prefs.path = ['all', 'PM', 'AI', 'EV', 'GV'].includes(raw.prefs?.path) ? raw.prefs.path : 'all';
  for (const [k, v] of Object.entries(raw.prefs?.detail || {})) if (['all', 'PM', 'AI', 'EV', 'GV'].includes(k) && [0, 1, 3].includes(v)) out.prefs.detail[k] = v;
  out.meta.onboarded = raw.meta?.onboarded === true;
  out.meta.weeklyHours = Number.isFinite(raw.meta?.weeklyHours) ? Math.min(40, Math.max(2, Math.round(raw.meta.weeklyHours))) : 15;
  out.meta.lastExported = iso(raw.meta?.lastExported);
  // Career ladder: the rung he is aiming for, and the show items he has ticked per rung.
  const rungIds = new Set((cur.rungIds || []));
  out.ladder.target = rungIds.has(raw.ladder?.target) ? raw.ladder.target : null;
  for (const [id, checks] of Object.entries(raw.ladder?.show || {})) {
    if (!rungIds.has(id) || !checks || typeof checks !== 'object') continue;
    const kept = Object.fromEntries(Object.entries(checks).filter(([k, v]) => v === true && /^[a-z0-9]{1,16}$/.test(k)));
    if (Object.keys(kept).length) out.ladder.show[id] = kept;
  }
  out.curriculum = cur.meta.version;
  out.updated = iso(raw.updated);
  return out;
}

let cur = null;
let idx = null; // indexed curriculum, for the write rule
let state = empty();
let undoStack = [];
const listeners = new Set();
const toastListeners = new Set();
let toastState = null;
const emit = () => listeners.forEach((l) => l());
// Told after every change the learner makes (not after a sync pull), so sync can save it.
const saveListeners = new Set();
const saved = () => saveListeners.forEach((l) => l());
export const onSaved = (fn) => { saveListeners.add(fn); return () => saveListeners.delete(fn); };
export const getProgress = () => state;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function initStore(curriculum) {
  if (cur) return;
  cur = curriculum;
  idx = indexCurriculum(cur);
  state = sanitize(load(), cur);
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = sanitize(load(), cur);
    emit();
  });
}

// update(fn, { toast, undo }): undo true keeps a snapshot so the toast can offer Undo.
export function update(fn, opts = {}) {
  const before = state;
  const next = structuredClone(state);
  fn(next);
  // Every write passes the prerequisite rule here, not only in the screens (logic.js enforceWrite).
  if (idx) enforceWrite(idx, before, next);
  next.updated = new Date().toISOString();
  state = next;
  save();
  saved();
  if (opts.undo) undoStack = [before, ...undoStack].slice(0, 20);
  if (opts.toast) showToast(opts.toast, opts.undo);
  emit();
}

export function undo() {
  const prev = undoStack.shift();
  if (!prev) return;
  state = { ...prev, updated: new Date().toISOString() };
  save();
  saved();
  emit();
  showToast('Undone.');
}

export function useProgress() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

// Toasts: one at a time, optional Undo.
let toastTimer = null;
export function showToast(text, canUndo = false) {
  toastState = { text, canUndo, id: Date.now() };
  toastListeners.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastState = null; toastListeners.forEach((l) => l()); }, canUndo ? 8000 : 4500);
}
export function dismissToast() {
  toastState = null;
  toastListeners.forEach((l) => l());
}
export function useToast() {
  return useSyncExternalStore((l) => { toastListeners.add(l); return () => toastListeners.delete(l); }, () => toastState);
}

export function exportProgress() {
  const when = new Date().toISOString();
  state = { ...state, meta: { ...state.meta, lastExported: when } };
  save();
  const blob = new Blob([JSON.stringify({ ...state, exported: when }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `roadmap-backup-${when.slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  emit();
}

// Check a parsed backup before anything is applied. Throws with a plain explanation when the file cannot be
// used; otherwise returns the cleaned progress, honest counts (recorded, counting now, waiting on
// prerequisites, from the same logic as the rest of the roadmap) and what was ignored or changed on the way.
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export function inspectBackup(raw, curriculum) {
  if (!isObj(raw) || !isObj(raw.comps)) throw new Error('That file is not a roadmap backup: it has no competency progress.');
  if (Number.isFinite(raw.schema) && raw.schema > SCHEMA) throw new Error('That backup was made by a newer version of the roadmap. Reload the page and try again.');
  for (const k of ['projects', 'resources', 'topics', 'archived', 'ladder', 'prefs', 'meta']) {
    if (raw[k] !== undefined && raw[k] !== null && !isObj(raw[k])) throw new Error(`That backup is damaged: "${k}" is not in the expected shape.`);
  }
  for (const k of ['sessions', 'focus']) {
    if (raw[k] !== undefined && raw[k] !== null && !Array.isArray(raw[k])) throw new Error(`That backup is damaged: "${k}" is not a list.`);
  }
  let next;
  try { next = sanitize(raw, curriculum); } catch { throw new Error('That backup could not be read. Nothing was changed.'); }

  const idx = indexCurriculum(curriculum);
  const done = (s) => s === 'demonstrated' || s === 'validated';
  const comps = Object.keys(next.comps);
  const projects = Object.keys(next.projects);
  const counts = {
    recorded: comps.filter((id) => done(next.comps[id].status)).length,
    counting: pillarProgress(idx, next).demonstrated,
    waiting: comps.filter((id) => isHeld(idx, next, id)).length,
    projectsRecorded: projects.filter((id) => ['delivered', 'validated'].includes(next.projects[id].status)).length,
    projectsCounting: projects.filter((id) => satisfied(idx, next, id)).length,
    projectsWaiting: projects.filter((id) => isHeld(idx, next, id)).length,
  };

  // What did not come through as it was. Unknown competencies are kept aside (archived), not lost.
  const n = (o) => (isObj(o) ? Object.keys(o).length : 0);
  const rawComps = Object.entries(raw.comps).filter(([, e]) => isObj(e));
  const rawProjects = Object.entries(raw.projects || {}).filter(([, e]) => isObj(e));
  const notes = [];
  const add = (count, one, many) => { if (count > 0) notes.push(`${count} ${count === 1 ? one : many}`); };
  add(Object.keys(next.archived).length - n(raw.archived), 'competency no longer in the roadmap was kept aside, not shown', 'competencies no longer in the roadmap were kept aside, not shown');
  add(n(raw.comps) - rawComps.length, 'damaged competency entry was skipped', 'damaged competency entries were skipped');
  add(rawComps.filter(([id, e]) => next.comps[id] && e.status !== undefined && e.status !== next.comps[id].status).length
    + rawProjects.filter(([id, e]) => next.projects[id] && e.status !== undefined && e.status !== next.projects[id].status).length, 'unknown status was reset to Not started', 'unknown statuses were reset to Not started');
  add(rawProjects.filter(([id]) => !next.projects[id]).length, 'project that is not in the roadmap was ignored', 'projects that are not in the roadmap were ignored');
  add(Object.entries(raw.resources || {}).filter(([id]) => !next.resources[id]).length + Object.entries(raw.topics || {}).filter(([id]) => !(id in next.topics)).length, 'resource or topic tick that is not in the roadmap was ignored', 'resource or topic ticks that are not in the roadmap were ignored');
  add((raw.sessions || []).length - next.sessions.length, 'session that was incomplete or points to something not in the roadmap was ignored', 'sessions that were incomplete or point to something not in the roadmap were ignored');
  add(rawComps.filter(([, e]) => (typeof e.evidence === 'string' && e.evidence.length > 2000) || (typeof e.notes === 'string' && e.notes.length > 8000)).length, 'competency with very long evidence or notes was shortened', 'competencies with very long evidence or notes were shortened');

  return { next, summary: { exported: iso(raw.exported) || iso(raw.updated), ...counts, sessions: next.sessions.length, items: comps.length, notes } };
}

// Read a backup without applying it, so the learner can see what it holds first.
export async function readBackup(file) {
  const text = await file.text();
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  return inspectBackup(raw, cur);
}
export function applyBackup(next) {
  undoStack = [state, ...undoStack].slice(0, 20);
  state = { ...next, updated: new Date().toISOString() };
  save();
  saved();
  emit();
}

// Sync: check a copy read from the gist exactly as a backup is checked.
export const inspectSynced = (raw) => inspectBackup(raw, cur);
// Sync: take the gist's copy. It keeps its own updated stamp, so both sides agree they are in step, and it
// does not count as a change to save back. Undo can still bring back what was here.
export function replaceFromSync(next) {
  undoStack = [state, ...undoStack].slice(0, 20);
  state = next;
  save();
  emit();
}

export function resetProgress() {
  undoStack = [state, ...undoStack].slice(0, 20);
  state = { ...empty(), curriculum: cur.meta.version, meta: { ...empty().meta, onboarded: true } };
  save();
  saved();
  emit();
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
