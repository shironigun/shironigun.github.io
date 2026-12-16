import { useSyncExternalStore } from 'react';
import { getChangeSeq, getDurability, getProgress, inspectSynced, isStaleTab, mergeRemoteChallenges, noteRemote, onSaved, replaceFromSync, showToast } from './store';

// Sync with a secret gist on his own GitHub account (his decision, 12 Dec 2026: "just me, go with gist sync").
// A fine-grained token with only the Gists permission is pasted once per browser and kept in this browser alone,
// under its own key: never in the progress, never in an export, never in the repository. The site stays static;
// the browser talks to api.github.com directly.

const CFG_KEY = 'roadmap-sync';
const FILE = 'roadmap-progress.json';
const API = 'https://api.github.com';
const DESCRIPTION = 'AI Product Leadership roadmap progress (synced from the roadmap page)';
export const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

// What to do, from three `updated` stamps: this browser's, the gist's (undefined when there is no file yet) and the
// one both had at the last sync (null before the first). Pure, so it is tested on its own.
export function syncDecision({ local, remote, synced }) {
  if (remote === undefined) return 'push'; // nothing on GitHub yet
  if (local === remote) return 'none';
  if (!synced) return local ? 'conflict' : 'pull'; // first sync here: an empty browser takes the gist, otherwise ask
  const localChanged = local !== synced;
  const remoteChanged = remote !== synced;
  if (localChanged && remoteChanged) return 'conflict';
  return remoteChanged ? 'pull' : 'push';
}

// ── Settings in this browser ──
function readCfg() {
  try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); return c && typeof c.token === 'string' ? c : null; } catch { return null; }
}
let cfg = typeof localStorage === 'undefined' ? null : readCfg();
function writeCfg(next) {
  cfg = next;
  try { if (next) localStorage.setItem(CFG_KEY, JSON.stringify(next)); else localStorage.removeItem(CFG_KEY); } catch { /* private mode: lives for this visit */ }
}

// ── Status, for the top bar and the dialog ──
// state: off | idle | saving | synced | offline | error | conflict
noteRemote(cfg ? 'pending' : 'off');
let status = { state: cfg ? 'idle' : 'off', at: cfg?.lastSyncAt || null, message: '', login: cfg?.login || null, url: cfg?.gistUrl || null };
const listeners = new Set();
function setStatus(patch) {
  status = { ...status, ...patch, login: cfg?.login || null, url: cfg?.gistUrl || null };
  listeners.forEach((l) => l());
}
export const useSync = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => status);
export const isConnected = () => Boolean(cfg);

// ── GitHub API ──
class SyncError extends Error {
  constructor(message, kind = 'error') { super(message); this.kind = kind; }
}
async function gh(path, { method = 'GET', body, token = cfg?.token } = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new SyncError('Offline. Your changes are saved in this browser and will sync when you are back online.', 'offline');
  }
  if (res.status === 401) throw new SyncError('GitHub refused the token. It may have expired: connect again with a new one.');
  if (res.status === 403) throw new SyncError('The token cannot use gists. Give it Gists: Read and write, or rate limits were hit; try again later.');
  if (res.status === 404) return null;
  if (!res.ok) throw new SyncError(`GitHub answered ${res.status}. Try again in a moment.`);
  return res.status === 204 ? null : res.json();
}

async function readGist(id) {
  const g = await gh(`/gists/${id}`);
  if (!g) return { gone: true };
  const f = g.files?.[FILE];
  if (!f) return { gone: false, raw: undefined, url: g.html_url };
  let text = f.content;
  if (f.truncated) {
    const r = await fetch(f.raw_url, { cache: 'no-store' }).catch(() => null);
    if (!r?.ok) throw new SyncError('Could not read the saved progress from GitHub. Try again in a moment.');
    text = await r.text();
  }
  try { return { gone: false, raw: JSON.parse(text), url: g.html_url }; } catch { throw new SyncError('The progress file in the gist is damaged. Nothing was changed here.'); }
}

async function writeGist(progress) {
  const files = { [FILE]: { content: JSON.stringify(progress, null, 1) } };
  if (cfg.gistId) {
    const g = await gh(`/gists/${cfg.gistId}`, { method: 'PATCH', body: { files } });
    if (g) return g;
  }
  const g = await gh('/gists', { method: 'POST', body: { description: DESCRIPTION, public: false, files } });
  writeCfg({ ...cfg, gistId: g.id, gistUrl: g.html_url });
  return g;
}

// ── Conflicts: a screen registers how to ask him (useConfirm) ──
let resolver = null;
export function setConflictResolver(fn) { resolver = fn; }

// ── The sync itself ──
let busy = false;
let again = false;
let lastRun = 0;
export async function syncNow({ quiet = true } = {}) {
  if (!cfg) return;
  if (busy) { again = true; return; }
  busy = true;
  lastRun = Date.now();
  setStatus({ state: 'saving', message: '' });
  // A tab that has seen a newer app's copy (8a review) sends nothing to GitHub and takes nothing from it: checked before any request and again before any write.
  const stale = () => { if (isStaleTab()) throw new SyncError('A newer version of the roadmap is open in another tab. Reload this page to sync.'); };
  try {
    stale();
    let remoteRaw;
    if (cfg.gistId) {
      const r = await readGist(cfg.gistId);
      if (r.gone) writeCfg({ ...cfg, gistId: null, gistUrl: null });
      else { remoteRaw = r.raw; if (r.url && r.url !== cfg.gistUrl) writeCfg({ ...cfg, gistUrl: r.url }); }
    }
    const local = getProgress();
    const decision = syncDecision({ local: local.updated || null, remote: remoteRaw === undefined ? undefined : (remoteRaw?.updated || null), synced: cfg.synced || null });
    let choice = decision;
    if (decision === 'conflict') {
      const remoteChecked = inspectSynced(remoteRaw);
      setStatus({ state: 'conflict', message: 'This browser and GitHub both changed since the last sync.' });
      choice = resolver ? await resolver({ local, remote: remoteChecked.next, remoteSummary: remoteChecked.summary }) : null;
      if (!choice) { busy = false; return; } // decide later: nothing is overwritten
    }
    stale();
    const wasFailed = getDurability().local === 'failed';
    let covered = true; // does GitHub now hold everything this browser holds?
    let seq = getChangeSeq();
    if (choice === 'pull' || choice === 'remote') {
      const { next, fromOlder } = inspectSynced(remoteRaw);
      next.updated = remoteRaw.updated || next.updated;
      // Said first, so the recovery toast that replaceFromSync may show (RG-1) is not replaced by this one.
      if (!quiet || choice === 'remote') showToast('Loaded your progress from GitHub. You can undo straight after.', true);
      const differs = replaceFromSync(next, { fromOlder }); // keeps this browser's challenge attempts that GitHub lacks (P7), and its unit ticks when GitHub's copy is from an older app
      covered = !differs;
      seq = getChangeSeq();
      writeCfg({ ...cfg, synced: next.updated || null });
    } else if (choice === 'push' || choice === 'local') {
      // Never write over a newer app's data, and fold GitHub's challenge attempts in before writing (P8).
      if (remoteRaw !== undefined) mergeRemoteChallenges(remoteRaw);
      seq = getChangeSeq();
      const snapshot = getProgress();
      await writeGist(snapshot);
      writeCfg({ ...cfg, synced: snapshot.updated || null });
    } else {
      writeCfg({ ...cfg, synced: local.updated || null });
    }
    const at = new Date().toISOString();
    writeCfg({ ...cfg, lastSyncAt: at });
    setStatus({ state: 'synced', at, message: '' });
    noteRemote(covered ? 'synced' : 'pending', seq);
    if (wasFailed && covered) showToast('Saved to GitHub.');
    if (!quiet && choice === 'none') showToast('Already in step with GitHub.');
  } catch (err) {
    setStatus({ state: err.kind === 'offline' ? 'offline' : 'error', message: err.message || 'Sync failed.' });
    noteRemote('failed');
    if (!quiet) showToast(err.message || 'Sync failed.');
  } finally {
    busy = false;
    if (again) { again = false; schedule(500); }
  }
}

let timer = null;
function schedule(ms = 2500) {
  if (!cfg) return;
  clearTimeout(timer);
  noteRemote('pending');
  setStatus({ state: 'saving' });
  timer = setTimeout(() => syncNow(), ms);
}

// Connect this browser: check the token, find the gist already made from another device, then sync.
export async function connect(token) {
  const t = token.trim();
  if (!t) throw new SyncError('Paste the token first.');
  let user;
  try { user = await gh('/user', { token: t }); } catch (e) {
    if (e.kind === 'offline') throw e;
    throw new SyncError("GitHub didn't accept that token. Check it was copied in full and hasn't expired.");
  }
  if (!user?.login) throw new SyncError('GitHub did not accept that token.');
  let found = null;
  for (let page = 1; page <= 5 && !found; page += 1) {
    const list = await gh(`/gists?per_page=100&page=${page}`, { token: t });
    if (!list?.length) break;
    found = list.find((g) => g.files && g.files[FILE]);
  }
  writeCfg({ token: t, login: user.login, gistId: found?.id || null, gistUrl: found?.html_url || null, synced: null, lastSyncAt: null });
  setStatus({ state: 'idle', message: '' });
  await syncNow({ quiet: false });
  return { login: user.login, existing: Boolean(found) };
}

// Forget the token in this browser. The gist and this browser's progress both stay.
export function disconnect() {
  clearTimeout(timer);
  writeCfg(null);
  noteRemote('off');
  setStatus({ state: 'off', at: null, message: '' });
}

// Start: sync on open, after each change (a few seconds later), when the tab comes back and when back online.
let started = false;
export function startSync() {
  if (started || typeof window === 'undefined') return;
  started = true;
  onSaved(() => schedule());
  document.addEventListener('visibilitychange', () => {
    if (!cfg) return;
    if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); timer = null; syncNow(); }
    else if (document.visibilityState === 'visible' && Date.now() - lastRun > 20000) syncNow();
  });
  window.addEventListener('online', () => { if (cfg) syncNow(); });
  if (cfg) syncNow();
}
