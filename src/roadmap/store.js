import { useSyncExternalStore } from 'react';
import { STATUS_ORDER, PROJECT_STATUSES, enforceWrite, indexCurriculum, isHeld, pillarProgress, satisfied } from './logic';
import { cleanEvidenceRun } from './simulatorReport';
import { restoreZoom } from './projectsLayout';
import { safeEntries } from './safeKey';
import { UNIT_ID } from './model';
import { attemptCount, cleanReset, countUnusableAttempts, emptyReset, latestStart, mergeChallengeState, mergeForRestore, mergeReset, resetCutoff, sameChallengeState, sanitizeChallenges, withChallengeMerge } from './challengeMerge';

export { mergeChallengeState };

// The learner's progress lives in this browser (his decision, 9 Dec 2026): it never enters the repository or
// the site bundle. Export and import move it between devices, and since 12 Dec 2026 he can also sync it to a
// secret gist on his own GitHub account (sync.js); the token for that never enters this progress.

const KEY = 'roadmap-progress';
// RG-1 (Batch 8a): a copy of this key written by an older app (schema missing or below 4) cannot carry unit ticks. This shadow
// key holds them (with the reset snapshot they were saved under), so a fresh load can put them back. The older app never touches it.
const SHADOW = 'roadmap-progress:units';
const RECOVERED_TOAST = 'An older version of the roadmap saved your progress in another tab or device. Your learning-unit ticks were kept here. Reload any other open roadmap tabs.';
const NEWER_TOAST = 'A newer version of the roadmap saved your progress in another tab. Reload this page to use it. Changes made here are no longer saved.';
// Set when another tab saved a copy from a newer app: from then on this tab never writes over it (8a review, the reverse of RG-1).
let newerSeen = false;
export const isStaleTab = () => newerSeen;
// Schema 3 (v1.4) adds practice-challenge attempts and their conflict archives. Schema 4 (Batch 1) adds units (empty until Batch 4)
// and archived.resources (ticks of resources the catalogue no longer lists). Schema 2 and 3 files load unchanged.
let SCHEMA = 4;
export const __setSchemaForTest = (n) => { SCHEMA = n; }; // tests only: act as an older app
export const __clearTombstoneForTest = () => { state.challengeReset = emptyReset(); state.updated = null; }; // tests only: a browser that never cleared its progress
const PILLARS = ['SF', 'PM', 'AI', 'EV', 'GV'];

const empty = () => ({
  schema: SCHEMA,
  curriculum: null,
  comps: {},
  resources: {},
  units: {},
  topics: {},
  projects: {},
  focus: [],
  sessions: [],
  pillarBaseline: {},
  prefs: { dls: 'selective', layout: 'canvas', deps: true, topicMode: 'branches', helpSeen: false, path: 'all', detail: {}, resView: 'map', projView: 'line', rungView: 'map', zoomDock: false },
  meta: { onboarded: false, weeklyHours: 15, lastExported: null },
  archived: { challengeConflicts: [], challengeOverflow: [] },
  challenges: {},
  challengeReset: emptyReset(), // the reset tombstone (Plan A, Task 10): see challengeMerge.js
  ladder: { target: null, show: {} },
  updated: null,
});

const CHALLENGE_ARCHIVES = ['challengeConflicts', 'challengeOverflow'];
// Kept-aside project work (Plan A, Task 14): archived.projects holds well-formed entries for projects this build's curriculum
// does not list (the practice release switch is off), and archived.sessions the sessions logged against them. Competency
// ids always contain a dash, so neither key can collide with an archived competency. Both are put back as soon as the
// project is in the curriculum again, and neither key exists unless something is set aside.
const ASIDE_ARCHIVES = ['projects', 'sessions'];
// archived.resources holds ticks of resources not in the catalogue: a resource id never collides with a competency id either.
const RESERVED_ARCHIVES = [...CHALLENGE_ARCHIVES, ...ASIDE_ARCHIVES, 'resources'];
const PROJECT_ID = /^[A-Z]\d{1,3}$/;
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const iso = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v.slice(0, 40) : null);
const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

const isPlain = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const cleanSession = (x) => ({ id: str(x.id, 40) || Math.random().toString(36).slice(2), date: x.date, minutes: Math.round(x.minutes), note: str(x.note, 500), ref: x.ref });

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
  for (const [id, e] of safeEntries(raw.comps)) {
    if (!e || typeof e !== 'object') continue;
    const entry = {
      status: STATUS_ORDER.includes(e.status) ? e.status : 'not-started',
      criteria: Object.fromEntries(safeEntries(e.criteria).filter(([, v]) => v === true)),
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
  for (const [id, e] of safeEntries(raw.archived)) if (!RESERVED_ARCHIVES.includes(id) && !out.comps[id] && !compIds.has(id)) out.archived[id] = e;
  // Challenge attempts are kept for any well-formed challenge id, even one this build does not list (the practice
  // content is behind a release switch), so no switch can ever cost recorded work.
  const kept = sanitizeChallenges(raw.challenges, raw.archived?.challengeConflicts, raw.archived?.challengeOverflow, raw.challengeReset);
  out.challengeReset = kept.challengeReset;
  out.challenges = kept.challenges;
  out.archived.challengeConflicts = kept.archived.challengeConflicts;
  out.archived.challengeOverflow = kept.archived.challengeOverflow;
  // A tick lives in exactly one place, chosen by catalogue membership: live when the resource is listed, archived when it is not
  // (ticks of unlisted resources used to be dropped). Ids held in both input places collapse the same way, so a restore needs no extra step.
  // Only well-formed ids are kept aside (and at most 5000), so an imported file cannot fill the browser's storage with junk.
  const asideRes = {}; let asideN = 0;
  for (const src of [raw.resources, raw.archived?.resources]) for (const [id, v] of safeEntries(src)) {
    if (v !== true) continue;
    if (resIds.has(id)) out.resources[id] = true; else if (id.length <= 100 && UNIT_ID.test(id) && !id.includes('#') && asideN < 5000 && !(id in asideRes)) { asideRes[id] = true; asideN += 1; }
  }
  if (Object.keys(asideRes).length) out.archived.resources = asideRes;
  for (const [id, v] of safeEntries(raw.units)) if (v === true && UNIT_ID.test(id)) out.units[id] = true;
  const topicIds = new Set();
  const walk = (list) => { for (const n of list || []) { if (n.id) topicIds.add(n.id); walk(n.kids); } };
  cur.competencies.forEach((c) => walk(c.tree));
  for (const [id, v] of safeEntries(raw.topics)) if ((v === true || v === 'learning' || v === 'skip') && topicIds.has(id)) out.topics[id] = v;
  const cleanProject = (e, simulation) => {
    const p = {
      status: PROJECT_STATUSES.includes(e.status) ? e.status : 'not-started',
      deliverables: Object.fromEntries(safeEntries(e.deliverables).filter(([, v]) => v === true)),
      link: str(e.link),
      validatedBy: str(e.validatedBy, 200),
    };
    // The pasted simulator-report header belongs to a simulation mini-project (M3). A malformed one is dropped.
    const evidenceRun = simulation ? cleanEvidenceRun(e.evidenceRun) : null;
    if (evidenceRun) p.evidenceRun = evidenceRun;
    return p;
  };
  const aside = isPlain(raw.archived?.projects) ? raw.archived.projects : {};
  const asideOut = {};
  for (const [id, e] of safeEntries(raw.projects)) {
    if (!e || typeof e !== 'object') continue;
    if (projIds.has(id)) out.projects[id] = cleanProject(e, cur.projects.find((p) => p.id === id)?.simulation === true);
    else if (PROJECT_ID.test(id)) asideOut[id] = cleanProject(e, true); // not in this curriculum: kept aside, never dropped
  }
  // Entries kept aside earlier: restored when the project is back, unless a live entry already exists.
  for (const [id, e] of safeEntries(aside)) {
    if (!e || typeof e !== 'object' || !PROJECT_ID.test(id)) continue;
    if (projIds.has(id)) { if (!out.projects[id]) out.projects[id] = cleanProject(e, cur.projects.find((p) => p.id === id)?.simulation === true); } else if (!asideOut[id]) asideOut[id] = cleanProject(e, true);
  }
  if (Object.keys(asideOut).length) out.archived.projects = asideOut;
  out.focus = Array.isArray(raw.focus) ? raw.focus.filter((id) => compIds.has(id)).slice(0, 3) : [];
  const refs = new Set([...compIds, ...projIds]);
  // Each raw session is cleaned exactly once (a missing id is generated once and reused), then goes to one place: the live
  // list when its ref is in the curriculum, or aside when it is not but looks like a project id (a heuristic).
  const sessionOk = (x) => x && typeof x === 'object' && day(x.date) && Number.isFinite(x.minutes) && x.minutes > 0 && x.minutes <= 24 * 60 && typeof x.ref === 'string';
  const live = [];
  const asideSessions = [];
  for (const x of Array.isArray(raw.sessions) ? raw.sessions : []) {
    if (!sessionOk(x)) continue;
    if (refs.has(x.ref)) live.push(cleanSession(x));
    else if (PROJECT_ID.test(x.ref)) asideSessions.push(cleanSession(x));
  }
  out.sessions = live.slice(-5000);
  // Sessions kept aside earlier: back into the list when their project is listed again, unless that id is already there.
  const sessionIds = new Set(out.sessions.map((x) => x.id));
  const asideIds = new Set(asideSessions.map((x) => x.id));
  for (const x of Array.isArray(raw.archived?.sessions) ? raw.archived.sessions : []) {
    if (!sessionOk(x)) continue;
    if (refs.has(x.ref)) { const c = cleanSession(x); if (!sessionIds.has(c.id)) { sessionIds.add(c.id); out.sessions.push(c); } }
    else if (PROJECT_ID.test(x.ref)) { const c = cleanSession(x); if (!asideIds.has(c.id)) { asideIds.add(c.id); asideSessions.push(c); } }
  }
  if (asideSessions.length) out.archived.sessions = asideSessions.slice(-5000);
  for (const p of PILLARS) if ([0, 1, 2].includes(raw.pillarBaseline?.[p])) out.pillarBaseline[p] = raw.pillarBaseline[p];
  out.prefs.dls = raw.prefs?.dls === 'full' ? 'full' : 'selective';
  out.prefs.layout = raw.prefs?.layout === 'grid' ? 'grid' : 'canvas';
  out.prefs.deps = raw.prefs?.deps !== false;
  out.prefs.topicMode = ['branches', 'inline', 'hidden'].includes(raw.prefs?.topicMode) ? raw.prefs.topicMode : 'branches';
  out.prefs.helpSeen = raw.prefs?.helpSeen === true;
  out.prefs.resView = raw.prefs?.resView === 'table' ? 'table' : 'map';
  out.prefs.projView = raw.prefs?.projView === 'board' ? 'board' : 'line';
  { const z = restoreZoom(raw.prefs?.projZoom); if (z !== null) out.prefs.projZoom = z; } // the Projects line's zoom, clamped; absent means Fit
  out.prefs.rungView = raw.prefs?.rungView === 'list' ? 'list' : 'map';
  out.prefs.zoomDock = raw.prefs?.zoomDock === true; // the zoom bar in the side panel, on every map
  out.prefs.path = ['all', 'PM', 'AI', 'EV', 'GV'].includes(raw.prefs?.path) ? raw.prefs.path : 'all';
  for (const [k, v] of safeEntries(raw.prefs?.detail)) if (['all', 'PM', 'AI', 'EV', 'GV'].includes(k) && [0, 1, 3].includes(v)) out.prefs.detail[k] = v;
  out.meta.onboarded = raw.meta?.onboarded === true;
  out.meta.weeklyHours = Number.isFinite(raw.meta?.weeklyHours) ? Math.min(40, Math.max(2, Math.round(raw.meta.weeklyHours))) : 15;
  out.meta.lastExported = iso(raw.meta?.lastExported);
  // Career ladder: the rung he is aiming for, and the show items he has ticked per rung.
  const rungIds = new Set((cur.rungIds || []));
  out.ladder.target = rungIds.has(raw.ladder?.target) ? raw.ladder.target : null;
  for (const [id, checks] of safeEntries(raw.ladder?.show)) {
    if (!rungIds.has(id) || !checks || typeof checks !== 'object') continue;
    const kept = Object.fromEntries(safeEntries(checks).filter(([k, v]) => v === true && /^[a-z0-9]{1,16}$/.test(k)));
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
// An older copy (schema missing or below 4) has no opinion on units. Decided by the raw schema, never by an empty `units`:
// a schema-4 copy with `units: {}` is a real "no ticks". A future schema is not older (it keeps its existing rejection).
const isOlderCopy = (raw) => isObj(raw) && !(Number.isFinite(raw.schema) && raw.schema >= 4);
// Does the older copy hold an active reset (in resets, not undone) that `known`, the reset snapshot this side already has, lacks?
// Then he cleared everything in the older tab and the units must go too. Sets are compared, never timestamps (B8-1).
const hasNewReset = (theirs, known) => {
  const seen = new Set(cleanReset(known).resets);
  const { resets, undone } = cleanReset(theirs);
  return resets.some((x) => !undone.includes(x) && !seen.has(x));
};
// The units to keep when an older copy comes in, or null (nothing held, not older, or he reset in the older tab).
const keptUnits = (raw, held, known) => (isOlderCopy(raw) && Object.keys(held || {}).length && !hasNewReset(raw.challengeReset, known) ? { ...held } : null);
// The shadow, cleaned the way sanitize cleans units (malformed ids dropped); null when absent or corrupt.
function loadShadow() {
  try {
    const s = JSON.parse(localStorage.getItem(SHADOW) || 'null');
    return isObj(s) ? { units: sanitize({ units: s.units }, cur).units, reset: cleanReset(s.reset) } : null;
  } catch { return null; }
}
// One recovery event: the repaired state is a real change (saved, shadow written, sync told) with one toast. The new stamp
// makes sync push the units back. The save writes schema 4, so a tab reacting to it is not an older copy: no loop.
function repaired() {
  state.updated = new Date().toISOString();
  markChanged();
  save();
  saved();
  showToast(RECOVERED_TOAST);
}
// ── Durability: is the latest change saved anywhere? (Plan A, U7) ──
// Counts as saved only when a local save succeeds, a sync write succeeds, or a backup export completes. Keeping the
// session working in memory never counts. changeSeq numbers the changes; durableSeq is the last one made durable.
let changeSeq = 0;
let durableSeq = 0;
let durability = { local: 'saved', remote: 'off', lastDurableAt: null, unsaved: false };
const durListeners = new Set();
let unloadGuard = false;
const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; return ''; };
function setDurability(patch) {
  durability = { ...durability, ...patch, unsaved: changeSeq > durableSeq };
  const want = durability.unsaved && durability.local === 'failed';
  if (want !== unloadGuard && typeof window !== 'undefined') { // ask before leaving a page whose changes live only in memory
    unloadGuard = want;
    window[want ? 'addEventListener' : 'removeEventListener']?.('beforeunload', onBeforeUnload);
  }
  durListeners.forEach((l) => l());
}
const markChanged = () => { changeSeq += 1; };
export const getChangeSeq = () => changeSeq;
export const getDurability = () => durability;
export const useDurability = () => useSyncExternalStore((l) => { durListeners.add(l); return () => durListeners.delete(l); }, () => durability);
// What to tell him, from the durability state (null: nothing to say).
export function durabilityBanner(d) {
  if (d.local !== 'failed') return null;
  if (d.unsaved) return 'Your latest changes are not saved anywhere yet. Export a backup now.';
  if (d.remote === 'synced') return 'Saved to GitHub, but not in this browser (storage is full).';
  return null;
}
// Sync tells the store how the remote copy stands. A synced copy covers every change up to seq.
export function noteRemote(remote, seq = changeSeq) {
  if (remote === 'synced') { durableSeq = Math.max(durableSeq, seq); setDurability({ remote, lastDurableAt: new Date().toISOString() }); } else setDurability({ remote });
}
function noteExported() {
  durableSeq = changeSeq;
  setDurability({ lastDurableAt: new Date().toISOString() });
}

function save() {
  if (newerSeen) { setDurability({ local: 'failed' }); return false; } // writing would put this older schema over the newer copy
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { ok = false; }
  // Written after the main key. If only this write fails the save is not fully durable (B8-2), so it is reported as failed.
  if (ok) try { localStorage.setItem(SHADOW, JSON.stringify({ units: state.units, reset: cleanReset(state.challengeReset), savedAt: new Date().toISOString() })); } catch { ok = false; }
  if (ok) { durableSeq = changeSeq; setDurability({ local: 'saved', lastDurableAt: new Date().toISOString() }); } else setDurability({ local: 'failed' });
  return ok;
}
// "Try saving again": the same save, on request. Saving is also tried on every later change.
export function retrySave() {
  const ok = save();
  if (ok) showToast('Saved in this browser.');
  emit();
  return ok;
}
// Approximate size of what is stored here, in bytes, and the point at which he is warned (browsers allow about 5 MB).
export const storedSize = () => new TextEncoder().encode(JSON.stringify(state)).length;
export const SIZE_WARN_BYTES = 4 * 1024 * 1024;

export function initStore(curriculum) {
  if (cur) return;
  cur = curriculum;
  idx = indexCurriculum(cur);
  const first = load();
  state = sanitize(first, cur);
  const shadow = isOlderCopy(first) ? loadShadow() : null;
  const back = shadow && keptUnits(first, shadow.units, shadow.reset);
  if (back) { state.units = back; repaired(); }
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    // Another tab saved. Take its copy, but keep any challenge attempts this tab holds that it lacks, and save the
    // merged state back so both tabs converge (Plan A, path P2). An older copy keeps this tab's unit ticks (RG-1).
    const raw = load();
    // A newer app's copy is neither older nor safe to take: keep this tab's state, write nothing back, say so once.
    if (isObj(raw) && Number.isFinite(raw.schema) && raw.schema > SCHEMA) { if (!newerSeen) showToast(NEWER_TOAST); newerSeen = true; emit(); return; }
    const incoming = sanitize(raw, cur);
    const kept = keptUnits(raw, state.units, state.challengeReset);
    if (kept) incoming.units = kept;
    const merged = withChallengeMerge(incoming, mergeChallengeState(state, incoming));
    state = merged;
    if (kept) repaired(); else if (!sameChallengeState(merged, incoming)) save();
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
  markChanged();
  save();
  saved();
  if (opts.undo) undoStack = [before, ...undoStack].slice(0, 20);
  if (opts.toast) showToast(opts.toast, opts.undo);
  emit();
}

export function undo() {
  const prev = undoStack.shift();
  if (!prev) return;
  // Everything goes back except challenge attempts and their archives, which are merged, so attempts made after the
  // snapshot survive (Plan A, path P4).
  state = { ...withChallengeMerge(prev, mergeForRestore(state, prev)), updated: new Date().toISOString() };
  markChanged();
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
  noteExported();
  showToast('Backup exported.');
  emit();
}

// Check a parsed backup before anything is applied. Throws with a plain explanation when the file cannot be
// used; otherwise returns the cleaned progress, honest counts (recorded, counting now, waiting on
// prerequisites, from the same logic as the rest of the roadmap) and what was ignored or changed on the way.
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export function inspectBackup(raw, curriculum) {
  if (!isObj(raw) || !isObj(raw.comps)) throw new Error('That file is not a roadmap backup: it has no competency progress.');
  if (Number.isFinite(raw.schema) && raw.schema > SCHEMA) throw new Error('That backup was made by a newer version of the roadmap. Reload the page and try again.');
  for (const k of ['projects', 'resources', 'topics', 'archived', 'ladder', 'prefs', 'meta', 'challenges', 'challengeReset']) {
    if (raw[k] !== undefined && raw[k] !== null && !isObj(raw[k])) throw new Error(`That backup is damaged: "${k}" is not in the expected shape.`);
  }
  for (const k of ['archived.challengeConflicts', 'archived.challengeOverflow']) {
    const v = raw.archived?.[k.split('.')[1]];
    if (v !== undefined && v !== null && !Array.isArray(v)) throw new Error(`That backup is damaged: "${k}" is not a list.`);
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
  const archivedComps = (o) => Object.keys(isObj(o) ? o : {}).filter((id) => !RESERVED_ARCHIVES.includes(id)).length;
  add(archivedComps(next.archived) - archivedComps(raw.archived), 'competency no longer in the roadmap was kept aside, not shown', 'competencies no longer in the roadmap were kept aside, not shown');
  add(n(raw.comps) - rawComps.length, 'damaged competency entry was skipped', 'damaged competency entries were skipped');
  add(rawComps.filter(([id, e]) => next.comps[id] && e.status !== undefined && e.status !== next.comps[id].status).length
    + rawProjects.filter(([id, e]) => next.projects[id] && e.status !== undefined && e.status !== next.projects[id].status).length, 'unknown status was reset to Not started', 'unknown statuses were reset to Not started');
  // Project work and sessions for projects this build does not list (practice switched off) are kept aside, not ignored.
  const asideNow = (o) => Object.keys(isObj(o?.projects) ? o.projects : {});
  const asideProjects = asideNow(next.archived).length;
  const asideSessionsTotal = (next.archived.sessions || []).length;
  const asideSessions = (next.archived.sessions || []).length - (Array.isArray(raw.archived?.sessions) ? raw.archived.sessions.length : 0);
  add(asideProjects, 'project that this version of the roadmap does not list was kept aside and comes back when it does', 'projects that this version of the roadmap does not list were kept aside and come back when it does');
  add(asideSessionsTotal, 'session for such a project was kept aside', 'sessions for such projects were kept aside');
  add(rawProjects.filter(([id]) => !next.projects[id] && !next.archived.projects?.[id]).length, 'project that is not in the roadmap was ignored', 'projects that are not in the roadmap were ignored');
  // Ticks of resources the catalogue no longer lists are kept aside (schema 4); only malformed ones are still ignored.
  const asideRes = next.archived.resources || {};
  add(Object.keys(asideRes).filter((id) => !isObj(raw.archived?.resources) || !raw.archived.resources[id]).length, 'resource tick that this version of the roadmap does not list was kept aside and comes back when it does', 'resource ticks that this version of the roadmap does not list were kept aside and come back when it does');
  // sanitize reads both maps, so count every id from either (once) that survived in neither place: malformed, not a tick, or over the cap.
  const rawResIds = new Set([raw.resources, raw.archived?.resources].flatMap((o) => Object.keys(isObj(o) ? o : {})));
  add([...rawResIds].filter((id) => !next.resources[id] && !asideRes[id]).length + Object.entries(raw.topics || {}).filter(([id]) => !(id in next.topics)).length, 'resource or topic tick that is not in the roadmap was ignored', 'resource or topic ticks that are not in the roadmap were ignored');
  add((raw.sessions || []).length - next.sessions.length - Math.max(0, asideSessions), 'session that was incomplete or points to something not in the roadmap was ignored', 'sessions that were incomplete or point to something not in the roadmap were ignored');
  add(rawComps.filter(([, e]) => (typeof e.evidence === 'string' && e.evidence.length > 2000) || (typeof e.notes === 'string' && e.notes.length > 8000)).length, 'competency with very long evidence or notes was shortened', 'competencies with very long evidence or notes were shortened');

  add(countUnusableAttempts(raw), 'challenge attempt without a valid start time was skipped', 'challenge attempts without a valid start time were skipped');

  // Challenge attempts here are never replaced by a backup: they are merged with it (Plan A, path P6). Say what is kept.
  const merge = mergeForRestore(state, next);
  const kept = attemptCount(state);
  const challengeNotes = [];
  if (kept > 0) challengeNotes.push(`kept your ${kept} challenge ${kept === 1 ? 'attempt' : 'attempts'}`);
  const archivedNow = new Set([...(state.archived?.challengeConflicts || []), ...(state.archived?.challengeOverflow || []), ...next.archived.challengeConflicts, ...next.archived.challengeOverflow].map((e) => e.key));
  const newlyArchived = [...merge.archived.challengeConflicts, ...merge.archived.challengeOverflow].filter((e) => !archivedNow.has(e.key)).length;
  if (newlyArchived > 0) challengeNotes.push(`${newlyArchived} conflicting challenge ${newlyArchived === 1 ? 'version was' : 'versions were'} kept in the archive`);

  // fromOlder: a sync pull keeps this browser's unit ticks from an older copy. noUnits: for the restore line (B8-6); it holds no count.
  return { next, fromOlder: isOlderCopy(raw), summary: { noUnits: raw.units === undefined || raw.units === null, exported: iso(raw.exported) || iso(raw.updated), ...counts, sessions: next.sessions.length, items: comps.length, notes, challengeNotes, challengeAttempts: attemptCount(merge) } };
}

// Read a backup without applying it, so the learner can see what it holds first.
export async function readBackup(file) {
  const text = await file.text();
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  return inspectBackup(raw, cur);
}
// The restore line (B8-6): only for a backup with no `units` field, and only while this browser has ticks. The count is read from the
// live state each time it is asked, so the confirmation shows what Restore will clear now, not what the preview saw.
export function backupUnitsWarning(summary) {
  const n = Object.keys(state.units).length;
  return summary?.noUnits && n > 0 ? `This backup has no learning-unit ticks; restoring clears the ${n} here. Undo brings them back.` : null;
}
export function applyBackup(next) {
  undoStack = [state, ...undoStack].slice(0, 20);
  // The backup wins for everything except challenge attempts and their archives, which are merged (path P6).
  state = { ...withChallengeMerge(next, mergeForRestore(state, next)), updated: new Date().toISOString() };
  markChanged();
  save();
  saved();
  emit();
}

// Sync: check a copy read from the gist exactly as a backup is checked.
export const inspectSynced = (raw) => inspectBackup(raw, cur);
// Sync: take the gist's copy. It keeps its own updated stamp, so both sides agree they are in step, and it
// does not count as a change to save back. Undo can still bring back what was here.
// Challenge attempts here that GitHub lacks are kept (path P7). When that makes the result differ from GitHub's copy, it
// is marked changed so the next sync pushes it. Returns whether it differs.
export function replaceFromSync(next, { fromOlder = false } = {}) {
  undoStack = [state, ...undoStack].slice(0, 20);
  // An older copy keeps the units held here (RG-1), unless it holds a reset this browser has not seen.
  const back = fromOlder && Object.keys(state.units).length && !hasNewReset(next.challengeReset, state.challengeReset) ? { ...state.units } : null;
  const merged = withChallengeMerge(back ? { ...next, units: back } : next, mergeChallengeState(state, next));
  const differs = Boolean(back) || !sameChallengeState(merged, next);
  state = differs ? { ...merged, updated: new Date().toISOString() } : merged;
  if (differs) markChanged();
  save();
  if (differs) saved();
  if (back) showToast(RECOVERED_TOAST);
  emit();
  return differs;
}

// Before pushing, fold what GitHub holds into this browser's challenge state, so a push never drops an attempt that
// only the remote copy has (path P8). Takes the raw remote file; throws if a newer version of the app wrote it.
// Returns whether this browser's state changed.
export function mergeRemoteChallenges(raw) {
  if (Number.isFinite(raw?.schema) && raw.schema > SCHEMA) throw new Error('The copy on GitHub was saved by a newer version of the roadmap. Reload the page to update it. Nothing was changed.');
  const remote = sanitizeChallenges(raw?.challenges, raw?.archived?.challengeConflicts, raw?.archived?.challengeOverflow, raw?.challengeReset);
  const merged = withChallengeMerge(state, mergeChallengeState(state, remote));
  if (sameChallengeState(merged, state)) return false;
  state = { ...merged, updated: new Date().toISOString() };
  markChanged();
  save();
  emit();
  return true;
}

export function resetProgress() {
  undoStack = [state, ...undoStack].slice(0, 20);
  // The reset leaves a tombstone (Plan A, Task 10): the instant is later than every earlier reset and every attempt held
  // here, so a sync can never bring the cleared attempts back from GitHub's copy. Undo lifts it.
  const was = resetCutoff({ resets: state.challengeReset?.resets || [], undone: [] });
  const at = new Date(Math.max(Date.now(), was + 1, latestStart(state) + 1)).toISOString();
  state = { ...empty(), curriculum: cur.meta.version, updated: new Date().toISOString(), challengeReset: mergeReset(state.challengeReset, { resets: [at], undone: [] }), meta: { ...empty().meta, onboarded: true } };
  markChanged();
  save();
  saved();
  emit();
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// The toast on screen now, if any (the screens use useToast; this is for tests and non-React callers).
export const getToast = () => toastState;
