// Practice-challenge attempts: the shapes, the cleaning and the merge. Pure functions (no storage, no clock), so the
// same code runs in the browser and in Node, and every merge gives the same result in any order.
// The rules are Plan A, Task 5 ("mergeChallengeState"): attempts are united by id; the version that loses a
// conflict is archived under a content key, never deleted; each challenge keeps its 10 latest attempts and
// the rest go to an overflow archive.
import { sha256 } from './sha256';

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
const challengeIdOk = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,20}$/.test(v);
const keyOk = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

function cleanScores(raw) {
  const out = {};
  if (isObj(raw)) for (const k of Object.keys(raw).sort()) if (/^[A-Za-z0-9_-]{1,40}$/.test(k) && Number.isFinite(raw[k]) && raw[k] >= 0 && raw[k] <= 100) out[k] = raw[k];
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
export function sanitizeChallenges(rawChallenges, rawConflicts, rawOverflow) {
  const challenges = {};
  if (isObj(rawChallenges)) {
    for (const id of Object.keys(rawChallenges).filter(challengeIdOk).sort()) { // every well-formed id is kept: no cap
      const list = isObj(rawChallenges[id]) && Array.isArray(rawChallenges[id].attempts) ? rawChallenges[id].attempts : [];
      const attempts = list.map(cleanAttempt).filter(Boolean);
      if (attempts.length) challenges[id] = { attempts };
    }
  }
  return mergeChallengeState(
    { challenges, archived: { challengeConflicts: cleanEntries(rawConflicts, false), challengeOverflow: cleanEntries(rawOverflow, true) } },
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
    return { win: xWins ? x : y, kind: 'review', lost: reviewPart(xWins ? y : x) };
  }
  return { win: hx < hy ? x : y }; // differs only in editedAt or afterReveal: nothing recorded is lost
}

const earlier = (a, b) => (ts(a.archivedAt) !== ts(b.archivedAt) ? ts(a.archivedAt) < ts(b.archivedAt) : a.archivedAt <= b.archivedAt);
const byKey = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const entriesOf = (s, k) => (Array.isArray(s?.archived?.[k]) ? s.archived[k].filter((e) => isObj(e) && typeof e.key === 'string') : []);
const attemptsOfState = (s, id) => (Array.isArray(s?.challenges?.[id]?.attempts) ? s.challenges[id].attempts.filter((x) => isObj(x) && typeof x.id === 'string') : []);

// mergeChallengeState(a, b) -> { challenges, archived: { challengeConflicts, challengeOverflow } }
// Deterministic, commutative and idempotent. Attempts are fully order-independent (any order, any grouping). The archive
// is too, except in one documented edge case: when a losing version is identical in content to the final winner, the
// archive can hold one redundant entry depending on merge order. No data is lost either way.
export function mergeChallengeState(a, b) {
  const conflicts = new Map();
  const overflow = new Map();
  const put = (map, e) => { const c = map.get(e.key); if (!c || earlier(e, c)) map.set(e.key, e); };
  for (const s of [a, b]) {
    for (const e of entriesOf(s, 'challengeConflicts')) put(conflicts, e);
    for (const e of entriesOf(s, 'challengeOverflow')) put(overflow, e);
  }
  const ids = [...new Set([...Object.keys(a?.challenges || {}), ...Object.keys(b?.challenges || {})])].sort();
  const challenges = {};
  for (const cid of ids) {
    const byId = new Map();
    for (const x of [...attemptsOfState(a, cid), ...attemptsOfState(b, cid)]) {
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
  return { challenges, archived: { challengeConflicts: [...conflicts.values()].sort(byKey), challengeOverflow: [...overflow.values()].sort(byKey) } };
}

// A state with the merged challenge parts put in. The competency archive in `archived` is kept as it is.
export const withChallengeMerge = (base, m) => ({ ...base, challenges: m.challenges, archived: { ...base.archived, ...m.archived } });
// Do two states hold the same challenge attempts and archives?
export const sameChallengeState = (x, y) => canonical([x.challenges, x.archived?.challengeConflicts, x.archived?.challengeOverflow]) === canonical([y.challenges, y.archived?.challengeConflicts, y.archived?.challengeOverflow]);
export const attemptCount = (s) => Object.values(s?.challenges || {}).reduce((n, c) => n + (c.attempts?.length || 0), 0);
