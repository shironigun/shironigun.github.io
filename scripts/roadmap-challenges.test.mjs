// Plan A, Task 6 (challenge lifecycle and logic) and Task 8 (the Overview card). Pure logic over the full merged
// curriculum, in memory. Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { sanitize } = await import('../src/roadmap/store.js');
const M = await import('../src/roadmap/challengeMerge.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = read('practice.json');
const merged = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice);
const cur = merged.curriculum; // the full content (practice included), whatever the release switch says
const idx = L.indexCurriculum(cur);
const ch = (id) => L.challengeById(idx, id);
const empty = () => sanitize(null, cur);
const T0 = Date.parse('2026-12-10T10:00:00.000Z');
const min = (n) => T0 + n * 60000;
const QUESTIONS = Array.from({ length: 10 }, (_, i) => `Question ${i + 1}: why?`);
// Start, write and submit one attempt on a text challenge.
const run = (p, c, at, answer = 'my answer') => {
  const { attemptId } = L.startAttempt(p, c, at);
  L.setAnswer(p, c, attemptId, answer, at);
  L.submitAttempt(p, c, attemptId, at + 1000);
  return attemptId;
};
const node = (id) => idx.byId.get(id) || idx.projById.get(id);
const chain = (id) => { const out = []; const walk = (x) => { for (const p of node(x)?.prereqs || []) if (!out.includes(p)) { walk(p); out.push(p); } }; walk(id); return out; };

test('CH-1 nextProject never returns M1 or M3', () => {
  const ids = new Set();
  const p = empty();
  ids.add(L.nextProject(idx, p).id);
  // every major done and counting: only the two mini-projects are left open, and still none is "next"
  const done = empty();
  for (const id of ['P1', 'P2', 'P3', 'P4', 'P5']) {
    for (const c of chain(id)) if (idx.byId.has(c)) done.comps[c] = { status: 'exercise-done', criteria: {}, exercise: true, learned: true, evidence: '', notes: '', validatedBy: '', updated: '' };
    done.projects[id] = { status: 'delivered', deliverables: {}, link: '', validatedBy: '' };
  }
  assert.equal(L.nextProject(idx, done), null);
  assert.ok(['P1', 'P2', 'P3', 'P4', 'P5'].includes([...ids][0]));
  assert.ok(idx.projects.some((x) => x.id === 'M1') && idx.projects.some((x) => x.id === 'M3'), 'the minis are in this curriculum');
});

test('CH-2 projectViews carries kind', () => {
  const views = L.projectViews(idx, empty());
  assert.deepEqual(Object.fromEntries(views.map((v) => [v.id, v.kind])), { P1: 'major', P2: 'major', P3: 'major', P4: 'major', P5: 'major', M1: 'mini', M3: 'mini' });
});

test('LC-3 a draft gives draft, and the reference stays hidden', () => {
  const p = empty();
  assert.equal(L.challengeState(p, 'CH1'), 'new');
  L.startAttempt(p, ch('CH1'), T0);
  assert.equal(L.challengeState(p, 'CH1'), 'draft');
  assert.equal(L.canRevealReference(p, 'CH1'), false);
});

test('LC-4 start, re-sanitize, start again resumes the same id', () => {
  let p = empty();
  const { attemptId } = L.startAttempt(p, ch('CH1'), T0);
  p = sanitize(JSON.parse(JSON.stringify(p)), cur);
  assert.deepEqual(L.startAttempt(p, ch('CH1'), min(5)), { attemptId });
  assert.equal(L.attemptsOf(p, 'CH1').length, 1);
});

test('LC-5 an overtime submission is accepted, and overtime is true; within the time it is false', () => {
  const p = empty();
  const c = ch('CH1');
  const a = L.startAttempt(p, c, T0).attemptId;
  const r = L.submitAttempt(p, c, a, min(c.minutes + 1));
  assert.equal(r.submitted, true);
  assert.equal(r.overtime, true);
  assert.equal(L.isOvertime(L.attemptsOf(p, 'CH1')[0], c), true);
  const q = empty();
  const b = L.startAttempt(q, c, T0).attemptId;
  assert.equal(L.submitAttempt(q, c, b, min(c.minutes - 1)).overtime, false);
  assert.equal('overtime' in L.attemptsOf(q, 'CH1')[0], false, 'never stored');
});

test('LC-6 an empty or incomplete submission is accepted and recorded exactly', () => {
  const p = empty();
  const a = L.startAttempt(p, ch('CH1'), T0).attemptId;
  const r = L.submitAttempt(p, ch('CH1'), a, min(1));
  assert.equal(r.submitted, true);
  assert.equal(r.incomplete, true);
  assert.equal(L.attemptsOf(p, 'CH1')[0].answer, '');
  const q = empty();
  const c6 = ch('CH6');
  const b = L.startAttempt(q, c6, T0, { questions: { questions: QUESTIONS } }).attemptId;
  L.answerNext(q, c6, b, 'only one', min(1));
  const r6 = L.submitAttempt(q, c6, b, min(2));
  assert.equal(r6.submitted, true);
  assert.equal(r6.incomplete, true);
  assert.equal(L.attemptsOf(q, 'CH6')[0].qa.length, 1);
});

test('LC-7 enforceWrite refuses a change to answer or qa[2].answer after submission, and allows scores and review', () => {
  const p = empty();
  const id1 = run(p, ch('CH1'), T0, 'original');
  const c6 = ch('CH6');
  const id6 = L.startAttempt(p, c6, T0, { questions: { questions: QUESTIONS } }).attemptId;
  for (let i = 0; i < 10; i += 1) L.answerNext(p, c6, id6, `answer ${i}`, min(i));
  L.submitAttempt(p, c6, id6, min(11));
  const before = structuredClone(p);
  const next = structuredClone(p);
  next.challenges.CH1.attempts[0].answer = 'edited afterwards';
  next.challenges.CH6.attempts[0].qa[2].answer = 'edited afterwards';
  next.challenges.CH6.attempts[0].submittedAt = '2030-01-01T00:00:00.000Z';
  const refused = L.enforceWrite(idx, before, next);
  assert.ok(refused.includes('CH1') && refused.includes('CH6'));
  assert.equal(next.challenges.CH1.attempts[0].answer, 'original');
  assert.equal(next.challenges.CH6.attempts[0].qa[2].answer, 'answer 2');
  assert.equal(next.challenges.CH6.attempts[0].submittedAt, before.challenges.CH6.attempts[0].submittedAt);
  // scores and review stay editable, and the edit sets scoredAt
  const ok = structuredClone(p);
  ok.challenges.CH1.attempts[0].scores = { findings: 30 };
  ok.challenges.CH6.attempts[0].review = [{ index: 0, note: 'weak' }];
  assert.deepEqual(L.enforceWrite(idx, before, ok), []);
  assert.deepEqual(ok.challenges.CH1.attempts[0].scores, { findings: 30 });
  assert.ok(ok.challenges.CH1.attempts[0].scoredAt, 'scoredAt was set by the edit');
  assert.deepEqual(ok.challenges.CH6.attempts[0].review, [{ index: 0, note: 'weak' }]);
  void id1;
});

test('LC-7b an attempt cannot be removed by a write, and scores on a draft are refused', () => {
  const p = empty();
  run(p, ch('CH1'), T0);
  L.startAttempt(p, ch('CH2'), T0);
  const next = structuredClone(p);
  next.challenges.CH1.attempts = [];
  next.challenges.CH2.attempts[0].scores = { x: 5 };
  const refused = L.enforceWrite(idx, p, next);
  assert.ok(refused.includes('CH1') && refused.includes('CH2'));
  assert.equal(next.challenges.CH1.attempts.length, 1);
  assert.deepEqual(next.challenges.CH2.attempts[0].scores, {});
});

test('LC-8 a retry after a submission has afterReveal true; the first attempt does not', () => {
  const p = empty();
  const first = run(p, ch('CH1'), T0);
  const { attemptId } = L.startAttempt(p, ch('CH1'), min(30));
  const list = L.attemptsOf(p, 'CH1');
  assert.equal(list.find((a) => a.id === first).afterReveal, false);
  assert.equal(list.find((a) => a.id === attemptId).afterReveal, true);
});

test('LC-9 ten attempts on CH1 refuse an eleventh with limit; CH2 still starts', () => {
  const p = empty();
  for (let i = 0; i < 10; i += 1) run(p, ch('CH1'), min(i * 5));
  assert.equal(L.attemptsOf(p, 'CH1').length, 10);
  assert.deepEqual(L.startAttempt(p, ch('CH1'), min(100)), { refused: 'limit' });
  assert.ok(L.startAttempt(p, ch('CH2'), min(100)).attemptId);
});

test('LC-10 challenge states never change any isLocked or satisfied result', () => {
  const base = empty();
  const busy = empty();
  for (const c of cur.challenges) { run(busy, c.format === 'qa10' ? { ...c, format: 'text' } : c, T0); L.startAttempt(busy, c, min(60), { questions: { questions: QUESTIONS } }); }
  const all = [...cur.competencies.map((c) => c.id), ...cur.projects.map((p) => p.id)];
  for (const id of all) {
    assert.equal(L.isLocked(idx, busy, id), L.isLocked(idx, base, id), id);
    assert.equal(L.satisfied(idx, busy, id), L.satisfied(idx, base, id), id);
    assert.equal(L.projectState(idx, busy, id) === undefined, false);
  }
  assert.deepEqual(T.nextUp(idx, busy), T.nextUp(idx, base), 'challenges never change what Next up offers');
});

test('LC-11 in qa10, answerNext locks answer i and question i+1 is not returned until i is answered', () => {
  const p = empty();
  const c6 = ch('CH6');
  const id = L.startAttempt(p, c6, T0, { questions: { questions: QUESTIONS } }).attemptId;
  assert.deepEqual(L.currentQuestion(p, c6, id), { index: 0, text: QUESTIONS[0], total: 10 });
  assert.equal(JSON.stringify(L.currentQuestion(p, c6, id)).includes(QUESTIONS[1]), false, 'question 2 is not returned');
  assert.deepEqual(L.answerNext(p, c6, id, 'first', min(1)), { index: 0 });
  assert.equal(L.currentQuestion(p, c6, id).text, QUESTIONS[1]);
  // a later change to the locked answer is refused by the write rule, even on a draft
  const next = structuredClone(p);
  next.challenges.CH6.attempts[0].qa[0].answer = 'changed my mind';
  next.challenges.CH6.attempts[0].questions[5] = 'swapped';
  assert.deepEqual(L.enforceWrite(idx, p, next), ['CH6']);
  assert.equal(next.challenges.CH6.attempts[0].qa[0].answer, 'first');
  assert.equal(next.challenges.CH6.attempts[0].questions[5], QUESTIONS[5]);
  for (let i = 1; i < 10; i += 1) L.answerNext(p, c6, id, `a${i}`, min(i + 1));
  assert.equal(L.currentQuestion(p, c6, id), null);
  assert.deepEqual(L.answerNext(p, c6, id, 'extra', min(20)), { refused: 'all-answered' });
});

test('LC-12 CH6 needs a valid questions file: missing, 9 questions or a non-string entry are refused', () => {
  const c6 = ch('CH6');
  assert.deepEqual(L.startAttempt(empty(), c6, T0), { refused: 'questions-missing' });
  assert.deepEqual(L.startAttempt(empty(), c6, T0, { questions: { questions: QUESTIONS.slice(0, 9) } }), { refused: 'questions-missing' });
  assert.deepEqual(L.startAttempt(empty(), c6, T0, { questions: { questions: [...QUESTIONS.slice(0, 9), 7] } }), { refused: 'questions-missing' });
  assert.deepEqual(L.startAttempt(empty(), c6, T0, { questions: 'not json' }), { refused: 'questions-missing' });
  assert.ok(L.startAttempt(empty(), c6, T0, { questions: JSON.stringify({ questions: QUESTIONS }) }).attemptId);
});

const state = (m) => structuredClone({ challenges: m.challenges, archived: m.archived });
const sub = (o = {}) => ({ id: 'a1', startedAt: new Date(min(0)).toISOString(), editedAt: new Date(min(30)).toISOString(), submittedAt: new Date(min(30)).toISOString(), answer: 'A', scores: {}, afterReveal: false, ...o });
const st = (attempts, cid = 'CH1') => ({ challenges: { [cid]: { attempts } }, archived: { challengeConflicts: [], challengeOverflow: [] } });

test('LC-13 restoreConflict restores each of the four kinds, and always keeps the archive entry', () => {
  // submission
  const m1 = M.mergeChallengeState(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  const p1 = state(m1);
  const e1 = p1.archived.challengeConflicts[0];
  const r1 = L.restoreConflict(p1, e1.key, min(60));
  assert.equal(r1.attemptId, `r-${e1.key.slice(0, 12)}`);
  const got = p1.challenges.CH1.attempts.find((a) => a.id === r1.attemptId);
  assert.deepEqual({ ...got, id: 'x' }, { ...e1.attempt, id: 'x' }, 'content copied unchanged');
  assert.ok(p1.archived.challengeConflicts.some((e) => e.key === e1.key));
  // draft
  const m2 = M.mergeChallengeState(st([{ ...sub(), submittedAt: null, answer: 'later words', editedAt: new Date(min(50)).toISOString() }]), st([sub({ answer: 'submitted' })]));
  const p2 = state(m2);
  const e2 = p2.archived.challengeConflicts[0];
  assert.equal(e2.kind, 'draft');
  const r2 = L.restoreConflict(p2, e2.key, min(60));
  const d = p2.challenges.CH1.attempts.find((a) => a.id === r2.attemptId);
  assert.equal(d.submittedAt, null);
  assert.equal(d.answer, 'later words');
  assert.equal(d.editedAt, new Date(min(60)).toISOString());
  assert.deepEqual(L.restoreConflict(p2, e2.key, min(61)), { attemptId: r2.attemptId }, 'a second restore is a no-op');
  assert.equal(p2.challenges.CH1.attempts.length, 2);
  assert.ok(p2.archived.challengeConflicts.some((e) => e.key === e2.key));
  // a draft restore is refused while another draft is open
  const p2b = state(m2);
  L.startAttempt(p2b, ch('CH1'), min(70));
  assert.deepEqual(L.restoreConflict(p2b, e2.key, min(71)), { refused: 'draft-open' });
  // review
  const m3 = M.mergeChallengeState(st([sub({ scores: { findings: 10 }, scoredAt: new Date(min(40)).toISOString() })]), st([sub({ scores: { findings: 20 }, scoredAt: new Date(min(41)).toISOString() })]));
  const p3 = state(m3);
  const e3 = p3.archived.challengeConflicts[0];
  assert.equal(e3.kind, 'review');
  L.restoreConflict(p3, e3.key, min(60));
  assert.deepEqual(p3.challenges.CH1.attempts[0].scores, { findings: 10 });
  assert.ok(p3.archived.challengeConflicts.some((e) => e.key === e3.key));
  // overflow
  const many = Array.from({ length: 11 }, (_, i) => sub({ id: `o${i}`, startedAt: new Date(min(i)).toISOString(), submittedAt: new Date(min(i + 1)).toISOString() }));
  const m4 = M.mergeChallengeState(st(many), null);
  const p4 = state(m4);
  assert.equal(p4.archived.challengeOverflow.length, 1);
  p4.challenges.CH1.attempts.pop();
  const e4 = p4.archived.challengeOverflow[0];
  const r4 = L.restoreConflict(p4, e4.key, min(60));
  assert.equal(r4.attemptId, 'o0');
  assert.ok(p4.archived.challengeOverflow.some((e) => e.key === e4.key));
});

test('LC-14 restoring the same submission entry twice, and on two devices then syncing, gives one attempt r-<key12>', () => {
  const m = M.mergeChallengeState(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  const dev1 = state(m);
  const dev2 = state(m);
  const key = m.archived.challengeConflicts[0].key;
  const a = L.restoreConflict(dev1, key, min(60));
  assert.deepEqual(L.restoreConflict(dev1, key, min(90)), a);
  assert.equal(dev1.challenges.CH1.attempts.filter((x) => x.id === a.attemptId).length, 1);
  L.restoreConflict(dev2, key, min(75)); // a different moment on the other device
  const synced = M.mergeChallengeState(dev1, dev2);
  assert.equal(synced.challenges.CH1.attempts.filter((x) => x.id === `r-${key.slice(0, 12)}`).length, 1);
  assert.equal(synced.challenges.CH1.attempts.length, 2);
  assert.equal(synced.archived.challengeConflicts.length, 1, 'no new conflict: both restores are identical');
});

test('LC-15 an overflow restore at 10 attempts is refused, at 9 it re-inserts with the original id, and a second call is a no-op', () => {
  const many = Array.from({ length: 11 }, (_, i) => sub({ id: `o${String(i).padStart(2, '0')}`, startedAt: new Date(min(i)).toISOString(), submittedAt: new Date(min(i + 1)).toISOString() }));
  const p = state(M.mergeChallengeState(st(many), null));
  const key = p.archived.challengeOverflow[0].key;
  const gone = p.archived.challengeOverflow[0].attempt.id;
  assert.equal(p.challenges.CH1.attempts.length, 10);
  assert.deepEqual(L.restoreConflict(p, key, min(60)), { refused: 'limit' });
  p.challenges.CH1.attempts.pop();
  assert.deepEqual(L.restoreConflict(p, key, min(61)), { attemptId: gone });
  assert.equal(p.challenges.CH1.attempts.length, 10);
  assert.deepEqual(L.restoreConflict(p, key, min(62)), { attemptId: gone });
  assert.equal(p.challenges.CH1.attempts.length, 10);
  assert.equal(p.archived.challengeOverflow.length, 1, 'the entry is kept');
});

test('LC-16 a review restore archives the current scores first; restoring the newly archived entry swaps back with nothing lost', () => {
  const A = sub({ scores: { findings: 10, reasoning: 5 }, review: [{ index: 0, note: 'mine' }], scoredAt: new Date(min(40)).toISOString() });
  const B = sub({ scores: { findings: 30 }, review: [{ index: 0, note: 'theirs' }], scoredAt: new Date(min(41)).toISOString() });
  const p = state(M.mergeChallengeState(st([A]), st([B])));
  assert.deepEqual(p.challenges.CH1.attempts[0].scores, { findings: 30 });
  const lost = p.archived.challengeConflicts[0];
  L.restoreConflict(p, lost.key, min(60));
  const a = () => p.challenges.CH1.attempts[0];
  assert.deepEqual([a().scores, a().review], [{ findings: 10, reasoning: 5 }, [{ index: 0, note: 'mine' }]]);
  assert.equal(p.archived.challengeConflicts.length, 2);
  const swapped = p.archived.challengeConflicts.find((e) => e.key !== lost.key);
  assert.deepEqual([swapped.attempt.scores, swapped.attempt.review], [{ findings: 30 }, [{ index: 0, note: 'theirs' }]]);
  assert.deepEqual(L.restoreConflict(p, lost.key, min(61)), { attemptId: 'a1' }, 'restoring the same entry again is a no-op');
  L.restoreConflict(p, swapped.key, min(62));
  assert.deepEqual([a().scores, a().review], [{ findings: 30 }, [{ index: 0, note: 'theirs' }]]);
  const held = p.archived.challengeConflicts.map((e) => e.attempt.review[0].note);
  assert.ok(held.includes('mine') && held.includes('theirs'), 'both versions of the scores and notes are in the archive');
});

// ───────────── Task 8: the Overview's practice challenge card ─────────────
test('T8-1 while live is false the learner curriculum has no challenges: no card, nothing crashes', () => {
  const learner = learnerCurriculum(cur, { ...practice, live: false });
  const lidx = L.indexCurriculum(learner);
  assert.deepEqual(lidx.challenges, []);
  assert.equal(L.nextChallenge(lidx, empty()), null);
  assert.equal(L.challengeCard(lidx, empty()), null);
  assert.equal(L.challengeById(lidx, 'CH1'), null);
  assert.deepEqual(L.challengesAfter(lidx, 'EV-14'), []);
  assert.equal(lidx.majors.length, 5);
  assert.equal(L.projectViews(lidx, empty()).length, 5);
  const src = fs.readFileSync(new URL('../src/roadmap/TodayView.jsx', import.meta.url), 'utf8');
  assert.match(src, /\{practice && \(/, 'the card is drawn only when there is a card, so no empty box');
});

test('T8-2 with a live curriculum, nextChallenge gives a challenge and the card carries no reference content', () => {
  const live = L.indexCurriculum(learnerCurriculum(cur, { ...practice, live: true }));
  assert.equal(live.challenges.length, 6);
  const p = empty();
  const n = L.nextChallenge(live, p);
  assert.equal(n.id, 'CH1', 'the first not yet submitted, in curriculum order');
  assert.equal(n.ready, false, 'its "best after" competency is not satisfied on an empty roadmap');
  const card = L.challengeCard(live, p);
  assert.deepEqual(Object.keys(card), ['id', 'title', 'type', 'minutes', 'bestAfter', 'state', 'ready', 'label']);
  assert.equal(card.label, L.CHALLENGE_LABEL);
  assert.equal(card.label, "Self-study, honour system. The reference answers are in this site's public source. The app shows them only after you submit, but it does not protect them.");
  assert.deepEqual(card.bestAfter, [{ id: 'EV-14', title: live.byId.get('EV-14').title }]);
  const c = live.chById.get('CH1');
  const text = JSON.stringify(card);
  for (const hidden of [c.brief, c.objective, c.reference, c.materials, 'rubric', 'findings']) assert.equal(text.includes(typeof hidden === 'string' ? hidden : JSON.stringify(hidden)), false, String(hidden).slice(0, 30));
  // a draft is offered first, wherever it is in the order
  L.startAttempt(p, live.chById.get('CH3'), T0);
  assert.equal(L.nextChallenge(live, p).id, 'CH3');
  assert.equal(L.challengeCard(live, p).state, 'draft');
  // once every challenge is submitted there is nothing to offer
  const all = empty();
  for (const x of live.challenges) { const id = L.startAttempt(all, x, T0, { questions: { questions: QUESTIONS } }).attemptId; L.submitAttempt(all, x, id, min(1)); }
  assert.equal(L.nextChallenge(live, all), null);
});

test('T8-3 the map and the Next project tile show majors only', () => {
  const read2 = (f) => fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8');
  assert.match(read2('MapView.jsx'), /mapProjects\(/);
  assert.match(read2('canvas/layout.js'), /mapProjects\(/);
  assert.doesNotMatch(read2('canvas/layout.js'), /idx\.projects\.filter/);
  assert.match(read2('tabModel.js'), /p\.kind !== 'mini' && p\.phase === phaseId/); // mapProjects: majors only
  assert.deepEqual(idx.majors.map((p) => p.id), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.ok(L.nextProject(idx, empty()).id.startsWith('P'));
});

// ───────────── Task 11: the challenge drawer's helpers (the screen draws what these decide) ─────────────
const LIMIT = "You've made 10 attempts at this challenge. Earlier ones are kept; no new attempt can start.";
const ten = (extra = {}) => Array.from({ length: 10 }, (_, i) => sub({ id: `t${String(i).padStart(2, '0')}`, startedAt: new Date(min(i)).toISOString(), submittedAt: new Date(min(i + 1)).toISOString(), ...extra }));

test('T11-1 the limit message is verbatim, and every refusal the drawer can show has words', () => {
  assert.equal(L.LIMIT_MESSAGE, LIMIT);
  assert.equal(L.restoreRefusal('limit'), LIMIT);
  for (const r of ['limit', 'draft-open', 'attempt-missing', 'not-found']) assert.ok(L.restoreRefusal(r).length > 10, r);
  assert.deepEqual(L.RESTORE_LABEL, { submission: 'Restore as a separate attempt', draft: 'Continue this draft', review: 'Use these scores and notes', overflow: 'Bring back' });
});

test('T11-2 restoreOption agrees with restoreConflict for each kind: label, blocked, done', () => {
  // submission: offered; once restored it is done; blocked at ten attempts
  const m = M.mergeChallengeState(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  const p = state(m);
  const e = p.archived.challengeConflicts[0];
  let o = L.restoreOption(p, e);
  assert.deepEqual([o.kind, o.label, o.done, o.blocked], ['submission', 'Restore as a separate attempt', false, null]);
  L.restoreConflict(p, e.key, min(60));
  assert.equal(L.restoreOption(p, e).done, true);
  const full = state(m);
  full.challenges.CH1.attempts = ten();
  o = L.restoreOption(full, e);
  assert.deepEqual([o.blocked, o.message], ['limit', LIMIT]);
  assert.deepEqual(L.restoreConflict(full, e.key, min(60)), { refused: 'limit' });
  assert.equal(full.archived.challengeConflicts.length, 1, 'refusing keeps the entry');
  // draft: blocked while a draft is open, offered otherwise, done after
  const md = M.mergeChallengeState(st([{ ...sub(), submittedAt: null, answer: 'later', editedAt: new Date(min(50)).toISOString() }]), st([sub({ answer: 'submitted' })]));
  const pd = state(md);
  const ed = pd.archived.challengeConflicts[0];
  assert.deepEqual([L.restoreOption(pd, ed).kind, L.restoreOption(pd, ed).label, L.restoreOption(pd, ed).blocked], ['draft', 'Continue this draft', null]);
  const open = state(md);
  L.startAttempt(open, ch('CH1'), min(70));
  assert.equal(L.restoreOption(open, ed).blocked, 'draft-open');
  assert.deepEqual(L.restoreConflict(open, ed.key, min(71)), { refused: 'draft-open' });
  L.restoreConflict(pd, ed.key, min(60));
  assert.equal(L.restoreOption(pd, ed).done, true);
  // review: offered; done once the values are in place; blocked when its attempt is gone
  const mr = M.mergeChallengeState(st([sub({ scores: { findings: 10 }, scoredAt: new Date(min(40)).toISOString() })]), st([sub({ scores: { findings: 20 }, scoredAt: new Date(min(41)).toISOString() })]));
  const pr = state(mr);
  const er = pr.archived.challengeConflicts[0];
  assert.deepEqual([L.restoreOption(pr, er).kind, L.restoreOption(pr, er).label, L.restoreOption(pr, er).done], ['review', 'Use these scores and notes', false]);
  L.restoreConflict(pr, er.key, min(60));
  assert.equal(L.restoreOption(pr, er).done, true);
  const gone = state(mr);
  gone.challenges.CH1.attempts = [];
  assert.equal(L.restoreOption(gone, er).blocked, 'attempt-missing');
  assert.deepEqual(L.restoreConflict(gone, er.key, min(60)), { refused: 'attempt-missing' });
  // overflow: "Bring back", blocked at ten, available at nine, done once back under its original id
  const po = state(M.mergeChallengeState(st(Array.from({ length: 11 }, (_, i) => sub({ id: `o${String(i).padStart(2, '0')}`, startedAt: new Date(min(i)).toISOString(), submittedAt: new Date(min(i + 1)).toISOString() }))), null));
  const eo = po.archived.challengeOverflow[0];
  assert.deepEqual([L.restoreOption(po, eo, true).kind, L.restoreOption(po, eo, true).label, L.restoreOption(po, eo, true).blocked], ['overflow', 'Bring back', 'limit']);
  po.challenges.CH1.attempts.pop();
  assert.equal(L.restoreOption(po, eo, true).blocked, null);
  L.restoreConflict(po, eo.key, min(60));
  assert.equal(L.restoreOption(po, eo, true).done, true);
  assert.equal(po.archived.challengeOverflow.length, 1, 'the overflow entry is kept');
});

test('T11-3 challengeArchive lists only this challenge, conflicts and overflow apart', () => {
  const p = empty();
  p.archived.challengeConflicts = [{ key: 'k1', challengeId: 'CH1', kind: 'draft', archivedAt: '2026-12-10T10:00:00.000Z', attempt: sub() }, { key: 'k2', challengeId: 'CH2', kind: 'draft', archivedAt: '2026-12-10T10:00:00.000Z', attempt: sub() }];
  p.archived.challengeOverflow = [{ key: 'k3', challengeId: 'CH1', archivedAt: '2026-12-10T10:00:00.000Z', attempt: sub() }];
  const a = L.challengeArchive(p, 'CH1');
  assert.deepEqual([a.conflicts.map((e) => e.key), a.overflow.map((e) => e.key)], [['k1'], ['k3']]);
  assert.deepEqual(L.challengeArchive(empty(), 'CH1'), { conflicts: [], overflow: [] });
});

test('T11-4 attemptScore totals the rubric from the challenge itself, clamping each score to its weight', () => {
  const c = ch('CH1'); // findings 40, prioritisation 30, reasoning 20, unknowns 10
  assert.deepEqual(L.attemptScore(c, sub()), { total: 0, max: 100, scored: false });
  assert.deepEqual(L.attemptScore(c, sub({ scores: { findings: 30, reasoning: 20 }, scoredAt: 'x' })), { total: 50, max: 100, scored: true });
  assert.equal(L.attemptScore(c, sub({ scores: { findings: 99, unknowns: -4, other: 5 } })).total, 40, 'over the weight is clamped, below zero is zero, unknown keys are ignored');
  assert.equal(L.clampScore(40, '12.6'), 13);
  assert.equal(L.clampScore(10, 11), 10);
  // scoring needs no reference: setScores works on a submitted attempt of a challenge with no reference file
  const p = empty();
  const a = run(p, c, T0);
  assert.deepEqual(L.setScores(p, c, a, { scores: { findings: 25 } }, min(5)), { ok: true });
  assert.equal(L.attemptScore(c, L.attemptsOf(p, 'CH1')[0]).total, 25);
});

test('T11-5 the drawer is wired in: the h param, search, the Overview card, the Practise chips, and the restore words', () => {
  const src = (f) => fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8');
  assert.match(src('RoadmapRoute.jsx'), /q\.get\('h'\) \? \{ kind: 'h'/);
  assert.match(src('RoadmapRoute.jsx'), /open\.kind === 'h' && idx\.chById\.has\(open\.id\)/);
  assert.match(src('Drawer.jsx'), /open\.kind === 'h' && <ChallengeDetail/);
  assert.match(src('SearchPalette.jsx'), /searchResults\(/);
  assert.doesNotMatch(src('SearchPalette.jsx'), /idx\.competencies/, 'the index moved out of the palette');
  assert.match(src('TodayView.jsx'), /openItem\('h', practice\.id\)/);
  assert.match(src('CompetencyDetail.jsx'), /challengesAfter\(idx, id\)/);
  assert.match(src('CompetencyDetail.jsx'), /practise\.length > 0 && .*Practise/);
  const detail = src('ChallengeDetail.jsx');
  assert.match(detail, /Kept from a sync or import conflict/);
  assert.match(detail, /after seeing the reference/i);
  assert.match(detail, /CHALLENGE_LABEL/);
  assert.match(detail, /LIMIT_MESSAGE/);
  assert.match(detail, /they are not access control/);
});

// ───────────── Task 11 fix: the qa10 start, answer and submit glue, exactly as ChallengeDetail calls it ─────────────
test('T11-6 loading a questions file then starting works with the value the screen passes (regression: "Load a questions file first")', () => {
  const c6 = ch('CH6');
  const fileText = JSON.stringify({ questions: QUESTIONS });
  const loaded = L.questionsStartOpts(fileText); // what StartPanel keeps after the file input
  assert.deepEqual(loaded, { questions: { questions: QUESTIONS } });
  // the bare parse result is NOT startAttempt's input; this was the bug
  assert.deepEqual(L.startAttempt(empty(), c6, T0, { questions: L.parseQuestionsFile(fileText) }), { refused: 'questions-missing' });
  const p = empty();
  const r = L.startAttempt(p, c6, T0, loaded);
  assert.ok(r.attemptId, 'the attempt starts');
  assert.deepEqual(L.attemptsOf(p, 'CH6')[0].questions, QUESTIONS);
  // invalid files give no start options, and the button's "not loaded" path stays refused
  for (const bad of ['not json', '{}', JSON.stringify({ questions: QUESTIONS.slice(0, 9) }), JSON.stringify({ questions: [...QUESTIONS.slice(0, 9), 4] })]) assert.equal(L.questionsStartOpts(bad), null);
  assert.deepEqual(L.startAttempt(empty(), c6, T0, {}), { refused: 'questions-missing' });
});

test('T11-7 the qa10 Next and submit glue: the current question, locking on Next, the incomplete check, a complete submit', () => {
  const c6 = ch('CH6');
  const p = empty();
  const id = L.startAttempt(p, c6, T0, L.questionsStartOpts(JSON.stringify({ questions: QUESTIONS }))).attemptId;
  assert.deepEqual(L.currentQuestion(p, c6, id), { index: 0, text: QUESTIONS[0], total: 10 });
  assert.deepEqual(L.answerNext(p, c6, id, 'first', min(1)), { index: 0 });
  assert.deepEqual(L.currentQuestion(p, c6, id), { index: 1, text: QUESTIONS[1], total: 10 });
  assert.equal(L.attemptsOf(p, 'CH6')[0].qa.length, 1, 'the screen counts answered from qa.length');
  assert.equal(L.isIncomplete(L.attemptsOf(p, 'CH6')[0]), true, 'fewer than 10: the screen asks first');
  for (let i = 1; i < 10; i += 1) L.answerNext(p, c6, id, `a${i}`, min(i + 1));
  assert.equal(L.currentQuestion(p, c6, id), null, 'all answered: the screen shows Submit');
  assert.deepEqual(L.answerNext(p, c6, id, 'extra', min(20)), { refused: 'all-answered' });
  assert.equal(L.isIncomplete(L.attemptsOf(p, 'CH6')[0]), false);
  const s = L.submitAttempt(p, c6, id, min(30));
  assert.deepEqual([s.submitted, s.incomplete], [true, false]);
  assert.equal(L.canRevealReference(p, 'CH6'), true);
  // text: the empty check the screen makes before confirming
  const t = empty();
  const tid = L.startAttempt(t, ch('CH1'), T0).attemptId;
  assert.equal(L.isIncomplete(L.attemptsOf(t, 'CH1')[0]), true);
  L.setAnswer(t, ch('CH1'), tid, 'something', min(1));
  assert.equal(L.isIncomplete(L.attemptsOf(t, 'CH1')[0]), false);
});
