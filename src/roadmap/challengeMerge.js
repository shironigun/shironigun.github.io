// Practice-challenge attempts: the shapes, the cleaning and the merge. Pure functions (no storage, no clock), so the
// same code runs in the browser and in Node, and every merge gives the same result in any order.
// The rules are Plan A, Task 5 ("mergeChallengeState"): attempts are united by id; the version that loses a
// conflict is archived under a content key, never deleted; each challenge keeps its 10 latest attempts and
// the rest go to an overflow archive.
import { sha256 } from './sha256';
import { isSafeKey } from './safeKey';

export const MAX_ATTEMPTS = 10;
export const ARCHIVE_KINDS = ['submission', 'draft', 'review'];
const EPOCH = '1970-01-01T00:00:00.000Z';

// JSON with sorted keys and no whitespace; undefined properties are left out.
export function canonical(v) {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
}
export const hashOf = (v) => sha256(canonical(v));

// A missing or invalid timestamp sorts as the earliest possible.
export const ts = (v) => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isNaN(t) ? -Infinity : t; };

// ── The reset tombstone (Plan A, Task 10) ──
// "Clear all progress" must stay cleared across sync, but a merge never removes work. So a reset leaves a tombstone:
// { resets, undone }, two grow-only sets of reset instants (ISO strings). Both sets merge by union, which keeps the merge
// commutative, idempotent and order-free. The effective cutoff is the latest reset that has not been undone; an attempt
// (or archive entry) that started at or before it is dropped, and one that started after it survives. Undoing a reset
// (or importing an older backup) adds that reset to `undone`, so it is lifted everywhere, including on GitHub's copy.
// Both sets are unbounded on purpose: they are tiny (a reset is rare) and dropping any instant could drop the effective
// cutoff or the undo history of a reset at or after it, letting cleared work come back.
const instant = (v) => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isNaN(t) ? null : new Date(t).toISOString(); };
export const emptyReset = () => ({ resets: [], undone: [] });
const cleanInstants = (raw) => [...new Set((Array.isArray(raw) ? raw : []).map(instant).filter(Boolean))].sort();
export const cleanReset = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? { resets: cleanInstants(raw.resets), undone: cleanInstants(raw.undone) } : emptyReset());
export const mergeReset = (a, b) => {
  const x = cleanReset(a);
  const y = cleanReset(b);
  return { resets: cleanInstants([...x.resets, ...y.resets]), undone: cleanInstants([...x.undone, ...y.undone]) };
};
// The latest reset not undone, as a time (-Infinity when none).
export const resetCutoff = (r) => {
  const t = cleanReset(r);
  const undone = new Set(t.undone);
  return t.resets.filter((x) => !undone.has(x)).reduce((m, x) => Math.max(m, Date.parse(x)), -Infinity);
};
// Restoring an earlier copy (undo, import) lifts every reset this copy holds that the earlier one does not.
export const liftResets = (current, earlier) => {
  const both = mergeReset(current, earlier);
  const had = new Set(cleanReset(earlier).resets);
  return { resets: both.resets, undone: cleanInstants([...both.undone, ...cleanReset(current).resets.filter((x) => !had.has(x))]) };
};
// The newest start time held in a state, so a new reset is never earlier than work this browser already holds.
export const latestStart = (s) => {
  let m = -Infinity;
  for (const c of Object.values(s?.challenges || {})) for (const x of c?.attempts || []) m = Math.max(m, ts(x.startedAt));
  for (const k of ['challengeConflicts', 'challengeOverflow']) for (const e of s?.archived?.[k] || []) m = Math.max(m, ts(e?.attempt?.startedAt));
  return m;
};
// A mutable part with nothing recorded: no scores, no (non-blank) review notes, no scoredAt. Losing a merge costs nothing.
const noScores = (s) => !s || typeof s !== 'object' || Object.keys(s).length === 0;
const noNotes = (r) => !Array.isArray(r) || r.every((n) => !n || typeof n.note !== 'string' || n.note.trim() === '');
const emptyMut = (x) => noScores(x.scores) && noNotes(x.review) && !x.scoredAt;
const isSub = (x) => typeof x.submittedAt === 'string' && x.submittedAt !== '';

const immOf = (x) => ({ id: x.id, startedAt: x.startedAt, submittedAt: x.submittedAt, answer: x.answer, questions: x.questions, qa: x.qa });
export const mutOf = (x) => ({ scores: x.scores, review: x.review, scoredAt: x.scoredAt });
const contentOf = (x) => ({ answer: x.answer, questions: x.questions, qa: x.qa });
export const reviewPart = (x) => Object.fromEntries(Object.entries({ id: x.id, ...mutOf(x) }).filter(([, v]) => v !== undefined));

// Content keys. archivedAt is not part of the key, so the same lost version archived on two devices is one entry.
export const entryKey = (challengeId, kind, attempt) => hashOf({ challengeId, kind, attempt });

// ── Cleaning (used by store.sanitize) ──
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const isoOr = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v.slice(0, 40) : null);
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const idOk = (v) => typeof v === 'string' && /^[A-Za-z0-9_.-]{1,40}$/.test(v);
const challengeIdOk = (v) => typeof v === 'string' && isSafeKey(v) && /^[A-Za-z0-9_-]{1,20}$/.test(v);
const keyOk = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

function cleanScores(raw) {
  const out = {};
  if (isObj(raw)) for (const k of Object.keys(raw).sort()) if (isSafeKey(k) && /^[A-Za-z0-9_-]{1,40}$/.test(k) && Number.isFinite(raw[k]) && raw[k] >= 0 && raw[k] <= 100) out[k] = raw[k];
  return out;
}
const cleanReviewNotes = (raw) => {
  const seen = new Set();
  const out = [];
  for (const r of Array.isArray(raw) ? raw : []) {
    if (!isObj(r) || !Number.isInteger(r.index) || r.index < 0 || r.index > 9 || seen.has(r.index)) continue;
    seen.add(r.index);
    out.push({ index: r.index, note: str(r.note, 4000) });
  }
  return out.sort((a, b) => a.index - b.index);
};

// One attempt, or null when it has no usable id or start time (the caller counts what it drops).
export function cleanAttempt(a) {
  if (!isObj(a) || !idOk(a.id)) return null;
  const startedAt = isoOr(a.startedAt);
  if (!startedAt) return null;
  const out = { id: a.id, startedAt };
  const editedAt = isoOr(a.editedAt);
  if (editedAt) out.editedAt = editedAt;
  out.submittedAt = isoOr(a.submittedAt);
  if (typeof a.answer === 'string') out.answer = str(a.answer, 20000);
  out.scores = cleanScores(a.scores);
  const scoredAt = isoOr(a.scoredAt);
  if (scoredAt) out.scoredAt = scoredAt;
  out.afterReveal = a.afterReveal === true;
  if (Array.isArray(a.questions)) out.questions = a.questions.slice(0, 10).map((q) => str(q, 2000));
  if (Array.isArray(a.qa)) {
    const seen = new Set();
    out.qa = [];
    for (const q of a.qa) {
      if (!isObj(q) || !Number.isInteger(q.index) || q.index < 0 || q.index > 9 || seen.has(q.index)) continue;
      seen.add(q.index);
      const e = { index: q.index, answer: str(q.answer, 20000) };
      const at = isoOr(q.answeredAt);
      if (at) e.answeredAt = at;
      out.qa.push(e);
    }
    out.qa.sort((x, y) => x.index - y.index);
  }
  if (Array.isArray(a.review)) out.review = cleanReviewNotes(a.review);
  return out;
}

// What a `review` archive entry holds: the attempt id and its whole mutable part.
export function cleanReviewPart(a) {
  if (!isObj(a) || !idOk(a.id)) return null;
  const out = { id: a.id, scores: cleanScores(a.scores) };
  if (Array.isArray(a.review)) out.review = cleanReviewNotes(a.review);
  const scoredAt = isoOr(a.scoredAt);
  if (scoredAt) out.scoredAt = scoredAt;
  return out;
}

function cleanEntries(raw, overflow) {
  const out = [];
  for (const e of Array.isArray(raw) ? raw : []) {
    if (!isObj(e) || !challengeIdOk(e.challengeId)) continue;
    const kind = overflow ? 'overflow' : e.kind;
    if (!overflow && !ARCHIVE_KINDS.includes(kind)) continue;
    const attempt = kind === 'review' ? cleanReviewPart(e.attempt) : cleanAttempt(e.attempt);
    if (!attempt) continue;
    const entry = { key: entryKey(e.challengeId, kind, attempt), challengeId: e.challengeId };
    if (!overflow) entry.kind = kind;
    entry.archivedAt = isoOr(e.archivedAt) || EPOCH;
    entry.attempt = attempt;
    out.push(entry);
  }
  return out;
}

// How many attempts in a raw file cannot be used (no id or start time), so imports can say so.
export function countUnusableAttempts(raw) {
  let n = 0;
  if (isObj(raw?.challenges)) {
    for (const v of Object.values(raw.challenges)) for (const a of (isObj(v) && Array.isArray(v.attempts) ? v.attempts : [])) if (!cleanAttempt(a)) n += 1;
  }
  return n;
}

// Raw challenges and archives (anything) to the clean, merged, limited shape.
export function sanitizeChallenges(rawChallenges, rawConflicts, rawOverflow, rawReset) {
  const challenges = {};
  if (isObj(rawChallenges)) {
    for (const id of Object.keys(rawChallenges).filter(challengeIdOk).sort()) { // every well-formed id is kept: no cap
      const list = isObj(rawChallenges[id]) && Array.isArray(rawChallenges[id].attempts) ? rawChallenges[id].attempts : [];
      const attempts = list.map(cleanAttempt).filter(Boolean);
      if (attempts.length) challenges[id] = { attempts };
    }
  }
  return mergeChallengeState(
    { challenges, archived: { challengeConflicts: cleanEntries(rawConflicts, false), challengeOverflow: cleanEntries(rawOverflow, true) }, challengeReset: cleanReset(rawReset) },
    null,
  );
}

// ── The merge ──
const stampOf = (...xs) => {
  let m = -Infinity;
  for (const x of xs) for (const k of ['startedAt', 'editedAt', 'submittedAt', 'scoredAt']) m = Math.max(m, ts(x?.[k]));
  return Number.isFinite(m) ? new Date(m).toISOString() : EPOCH;
};

// Two versions of one attempt id: who wins, and what (if anything) must be archived. Every comparison is a total
// order that ends in a content hash, so the outcome never depends on the argument order.
function resolve(x, y) {
  const hx = hashOf(x);
  const hy = hashOf(y);
  if (hx === hy) return { win: x };
  const sx = isSub(x);
  const sy = isSub(y);
  if (!sx && !sy) { // concurrent drafts
    const dx = ts(x.editedAt);
    const dy = ts(y.editedAt);
    const xWins = dx !== dy ? dx > dy : hx < hy;
    return { win: xWins ? x : y, kind: 'draft', lost: xWins ? y : x };
  }
  if (sx !== sy) { // a draft against a submitted version: the submitted one wins
    const [s, d] = sx ? [x, y] : [y, x];
    const differs = canonical(contentOf(d)) !== canonical(contentOf(s));
    return differs ? { win: s, kind: 'draft', lost: d } : { win: s };
  }
  const ix = hashOf(immOf(x));
  const iy = hashOf(immOf(y));
  if (ix !== iy) { // two different submissions
    const tx = ts(x.submittedAt);
    const ty = ts(y.submittedAt);
    const xWins = tx !== ty ? tx < ty : ix < iy;
    return { win: xWins ? x : y, kind: 'submission', lost: xWins ? y : x };
  }
  const mx = hashOf(mutOf(x));
  const my = hashOf(mutOf(y));
  if (mx !== my) { // same submission, different scores or review notes
    const cx = ts(x.scoredAt);
    const cy = ts(y.scoredAt);
    const xWins = cx !== cy ? cx > cy : mx < my;
    const loser = xWins ? y : x;
    if (emptyMut(loser)) return { win: xWins ? x : y }; // scoring over an unscored copy is not a conflict: nothing is lost
    return { win: xWins ? x : y, kind: 'review', lost: reviewPart(loser) };
  }
  return { win: hx < hy ? x : y }; // differs only in editedAt or afterReveal: nothing recorded is lost
}

const earlier = (a, b) => (ts(a.archivedAt) !== ts(b.archivedAt) ? ts(a.archivedAt) < ts(b.archivedAt) : a.archivedAt <= b.archivedAt);
const byKey = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const entriesOf = (s, k) => (Array.isArray(s?.archived?.[k]) ? s.archived[k].filter((e) => isObj(e) && typeof e.key === 'string') : []);
const attemptsOfState = (s, id) => (Array.isArray(s?.challenges?.[id]?.attempts) ? s.challenges[id].attempts.filter((x) => isObj(x) && typeof x.id === 'string') : []);

// mergeChallengeState(a, b) -> { challenges, archived: { challengeConflicts, challengeOverflow }, challengeReset }
// Deterministic, commutative and idempotent. Attempts are fully order-independent (any order, any grouping). The archive
// is too, except in one documented edge case: when a losing version is identical in content to the final winner, the
// archive can hold one redundant entry depending on merge order. No data is lost either way.
export function mergeChallengeState(a, b) {
  const conflicts = new Map();
  const overflow = new Map();
  const put = (map, e) => { const c = map.get(e.key); if (!c || earlier(e, c)) map.set(e.key, e); };
  // The reset tombstone: union both sides, then drop anything that started at or before the latest reset not undone.
  const challengeReset = mergeReset(a?.challengeReset, b?.challengeReset);
  const cutoff = resetCutoff(challengeReset);
  const cleared = (t) => Number.isFinite(cutoff) && t <= cutoff; // no valid start time counts as before the reset (sanitize drops such attempts anyway)
  // Every attempt the reset clears, wherever it lives: active attempts, the overflow archive, and submission or draft
  // conflict entries, judged by each one's startedAt. A review entry follows its attempt: it goes when its id is here.
  const droppedIds = new Set(); // `${challengeId}/${attemptId}`
  if (Number.isFinite(cutoff)) {
    for (const s of [a, b]) {
      for (const cid of Object.keys(s?.challenges || {})) for (const x of attemptsOfState(s, cid)) if (cleared(ts(x.startedAt))) droppedIds.add(`${cid}/${x.id}`);
      for (const e of entriesOf(s, 'challengeOverflow')) if (cleared(ts(e.attempt?.startedAt))) droppedIds.add(`${e.challengeId}/${e.attempt?.id}`);
      for (const e of entriesOf(s, 'challengeConflicts')) if (e.kind !== 'review' && cleared(ts(e.attempt?.startedAt))) droppedIds.add(`${e.challengeId}/${e.attempt?.id}`);
    }
  }
  for (const s of [a, b]) {
    for (const e of entriesOf(s, 'challengeConflicts')) put(conflicts, e);
    for (const e of entriesOf(s, 'challengeOverflow')) put(overflow, e);
  }
  const ids = [...new Set([...Object.keys(a?.challenges || {}), ...Object.keys(b?.challenges || {})])].filter(isSafeKey).sort();
  const challenges = {};
  for (const cid of ids) {
    const byId = new Map();
    for (const x of [...attemptsOfState(a, cid), ...attemptsOfState(b, cid)]) {
      if (cleared(ts(x.startedAt))) { droppedIds.add(`${cid}/${x.id}`); continue; }
      const cur = byId.get(x.id);
      if (!cur) { byId.set(x.id, x); continue; }
      const r = resolve(cur, x);
      byId.set(x.id, r.win);
      if (r.kind) {
        const attempt = r.lost;
        put(conflicts, { key: entryKey(cid, r.kind, attempt), challengeId: cid, kind: r.kind, archivedAt: stampOf(cur, x), attempt });
      }
    }
    const attempts = [...byId.values()].sort((p, q) => (ts(p.startedAt) !== ts(q.startedAt) ? ts(p.startedAt) - ts(q.startedAt) : p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
    if (attempts.length > MAX_ATTEMPTS) {
      for (const attempt of attempts.splice(0, attempts.length - MAX_ATTEMPTS)) {
        put(overflow, { key: entryKey(cid, 'overflow', attempt), challengeId: cid, archivedAt: stampOf(attempt), attempt });
      }
    }
    if (attempts.length) challenges[cid] = { attempts };
  }
  // Archive entries from before the reset go too. A review entry holds no start time: it goes when its scoring is at or before
  // the reset (or has no time), or when the attempt it belongs to was dropped here.
  const survives = (e) => {
    if (!Number.isFinite(cutoff)) return true;
    const at = e.kind === 'review' ? ts(e.attempt?.scoredAt) : ts(e.attempt?.startedAt);
    if (e.kind === 'review' && droppedIds.has(`${e.challengeId}/${e.attempt?.id}`)) return false;
    return !cleared(at);
  };
  const keep = (map) => [...map.values()].filter(survives).sort(byKey);
  return { challenges, archived: { challengeConflicts: keep(conflicts), challengeOverflow: keep(overflow) }, challengeReset };
}

// Merge for restoring an earlier copy (undo, import): the resets that copy predates are lifted first, so the work they
// cleared comes back, and stays back when the lift reaches GitHub.
export function mergeForRestore(current, earlier) {
  const challengeReset = liftResets(current?.challengeReset, earlier?.challengeReset);
  return mergeChallengeState({ ...current, challengeReset }, { ...earlier, challengeReset });
}

// A state with the merged challenge parts put in. The competency archive in `archived` is kept as it is.
export const withChallengeMerge = (base, m) => ({ ...base, challenges: m.challenges, archived: { ...base.archived, ...m.archived }, challengeReset: m.challengeReset });
// Do two states hold the same challenge attempts and archives?
export const sameChallengeState = (x, y) => canonical([x.challenges, x.archived?.challengeConflicts, x.archived?.challengeOverflow, cleanReset(x.challengeReset)]) === canonical([y.challenges, y.archived?.challengeConflicts, y.archived?.challengeOverflow, cleanReset(y.challengeReset)]);
export const attemptCount = (s) => Object.values(s?.challenges || {}).reduce((n, c) => n + (c.attempts?.length || 0), 0);
