import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CHALLENGE_LABEL, LIMIT_MESSAGE, answerNext, attemptScore, attemptsOf, canRevealReference, challengeArchive, challengeState, clampScore,
  currentQuestion, isIncomplete, isOvertime, questionsStartOpts, restoreConflict, restoreOption, restoreRefusal, setAnswer, setScores, startAttempt, submitAttempt,
} from './logic';
import { showToast, update } from './store';
import { useConfirm } from './controls';
import ChallengeMaterials from './ChallengeMaterials';
import ChallengeReference from './ChallengeReference';
import { Chip } from './ui';
import v from './Views.module.css';
import d from './ProjectDetail.module.css';
import c from './ChallengeDetail.module.css';

// The challenge drawer (Plan A, Task 11). Every write goes through update() and the pure lifecycle functions in logic.js,
// so the write rules (enforceWrite) apply here exactly as everywhere else. Practice is honour system: nothing here gates
// anything, and the reference is loaded only after an attempt at this challenge was submitted (ChallengeReference.jsx).

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const TYPE_NAME = { diagnostic: 'Diagnostic', defence: 'Defence' };
const STATE_TEXT = { new: 'Not started', draft: 'In progress', submitted: 'Submitted' };
const QUESTIONS_NOTE = 'These questions come from a file you load before starting.';

// Run a lifecycle function on a copy of the progress through the store, and return what it returned.
function run(fn, opts) {
  let result;
  update((p) => { result = fn(p); }, opts);
  return result;
}

// Elapsed milliseconds since an ISO time, ticking each second (wall-clock, so a reload or a closed tab loses nothing).
function useElapsed(startedAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return now - Date.parse(startedAt);
}

function Clock({ ch, startedAt }) {
  const ms = useElapsed(startedAt);
  const over = ms > ch.minutes * 60000;
  return (
    <div className={c.clockRow}>
      <span className={c.clock} role="timer" aria-label="Time since you started">{clock(ms)}</span>
      <span className={c.clockOf}>of {ch.minutes} minutes</span>
      {over && <span className={c.over}>Overtime by {clock(ms - ch.minutes * 60000)}</span>}
    </div>
  );
}

// A text box that keeps its own text while typing and hands it to onSave after a short pause, on blur, and on unmount.
function SavedText({ value, onSave, delay = 600, className, label, rows = 4 }) {
  const [text, setText] = useState(value);
  const pending = useRef(null);
  const timer = useRef(0);
  const save = useRef(onSave);
  save.current = onSave;
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const t = pending.current;
    pending.current = null;
    save.current(t);
  }, []);
  useEffect(() => flush, [flush]);
  useEffect(() => { if (pending.current === null) setText(value); }, [value]);
  return (
    <textarea className={className} rows={rows} value={text} aria-label={label} spellCheck
      onChange={(e) => { setText(e.target.value); pending.current = e.target.value; clearTimeout(timer.current); timer.current = setTimeout(flush, delay); }}
      onBlur={flush} />
  );
}

// ─── The open draft, text format ───
function TextDraft({ ch, attempt }) {
  const confirm = useConfirm();
  const [text, setText] = useState(attempt.answer || '');
  const latest = useRef(text);
  const saved = useRef(attempt.answer || '');
  const timer = useRef(0);
  const [savedAt, setSavedAt] = useState(null);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    const t = latest.current;
    run((p) => setAnswer(p, ch, attempt.id, t, Date.now()));
    setSavedAt(Date.now());
  }, [ch, attempt.id]);
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => { window.removeEventListener('pagehide', flush); flush(); };
  }, [flush]);

  const submit = async () => {
    if (!latest.current.trim() && !(await confirm({ title: 'Submit an empty answer?', body: 'Nothing is written yet. It will be recorded as it is, and you can start another attempt.', action: 'Submit' }))) return;
    clearTimeout(timer.current);
    saved.current = latest.current;
    const t = latest.current;
    const r = run((p) => { setAnswer(p, ch, attempt.id, t, Date.now()); return submitAttempt(p, ch, attempt.id, Date.now()); });
    if (r?.submitted) showToast(r.overtime ? 'Submitted, past the time limit. Score and review it below.' : 'Submitted. Score and review it below.');
  };

  return (
    <>
      <Clock ch={ch} startedAt={attempt.startedAt} />
      <label className={d.field}>
        <span>Your answer</span>
        <textarea className={c.editor} value={text} spellCheck
          onChange={(e) => { setText(e.target.value); latest.current = e.target.value; clearTimeout(timer.current); timer.current = setTimeout(flush, 600); }}
          onBlur={flush} />
      </label>
      <div className={d.deliverRow}>
        <button type="button" className={v.btnPrimary} onClick={submit}>Submit</button>
        <span className={c.saved} role="status">{savedAt ? 'Draft saved' : 'Saved as you type'}</span>
      </div>
    </>
  );
}

// ─── The open draft, qa10 format: one question at a time, each answer locked on Next ───
function QaDraft({ ch, attempt, progress }) {
  const confirm = useConfirm();
  const q = currentQuestion(progress, ch, attempt.id);
  const [text, setText] = useState('');
  const answered = attempt.qa.length;

  const next = () => {
    if (!text.trim()) return;
    run((p) => answerNext(p, ch, attempt.id, text, Date.now()));
    setText('');
  };
  const submit = async () => {
    if (answered < 10) {
      const body = `${answered} of 10 questions are answered. ${text.trim() ? 'The answer you are typing now is not recorded. ' : ''}What you submit is final and the questions you did not reach stay unanswered.`;
      if (!(await confirm({ title: `Submit with ${answered} of 10 answered?`, body, action: 'Submit' }))) return;
    }
    const r = run((p) => submitAttempt(p, ch, attempt.id, Date.now()));
    if (r?.submitted) showToast(r.overtime ? 'Submitted, past the time limit. Review each question below.' : 'Submitted. Review each question below.');
  };

  return (
    <>
      <Clock ch={ch} startedAt={attempt.startedAt} />
      <p className={c.progressText}>Answered {answered} of 10. An answer is locked when you press Next; there is no going back.</p>
      {q ? (
        <>
          <p className={c.question}><span className={c.qIndex}>Question {q.index + 1} of {q.total}</span>{q.text}</p>
          <label className={d.field}>
            <span>Your answer</span>
            <textarea key={q.index} className={`${c.editor} ${c.small}`} value={text} spellCheck onChange={(e) => setText(e.target.value)} />
          </label>
          <div className={d.deliverRow}>
            <button type="button" className={v.btnPrimary} disabled={!text.trim()} onClick={next}>{q.index === q.total - 1 ? 'Lock the last answer' : 'Next'}</button>
            <button type="button" className={d.linkBtn} onClick={submit}>Submit now</button>
          </div>
        </>
      ) : (
        <div className={d.deliverRow}>
          <button type="button" className={v.btnPrimary} onClick={submit}>Submit</button>
          <span className={c.saved}>All ten answered.</span>
        </div>
      )}
    </>
  );
}

// ─── Starting: text starts at once; qa10 needs its questions file first ───
function StartPanel({ ch, again }) {
  const [loaded, setLoaded] = useState(null); // startAttempt's opts for the loaded file; the questions are never drawn
  const [error, setError] = useState('');
  const qa = ch.format === 'qa10';
  const begin = () => {
    const r = run((p) => startAttempt(p, ch, Date.now(), loaded || {}));
    if (r?.refused === 'limit') showToast(LIMIT_MESSAGE);
    else if (r?.refused === 'questions-missing') setError('Load a questions file first.');
  };
  const load = async (e) => {
    const file = e.target.files?.[0];
    setLoaded(null);
    setError('');
    if (!file) return;
    const opts = questionsStartOpts(await file.text());
    if (opts) setLoaded(opts);
    else setError('That is not a questions file. It needs { "questions": [ … ] } with exactly 10 non-empty questions.');
  };
  return (
    <>
      {qa && (
        <>
          <p className={d.hint}>{QUESTIONS_NOTE} Ask a study partner, or a separate session you do not read, to prepare it. The questions stay hidden until you reach them.</p>
          <label className={c.fileRow}>
            <span>Questions file (.json)</span>
            <input type="file" accept="application/json,.json" onChange={load} />
          </label>
          {error && <p className={c.error} role="alert">{error}</p>}
          {loaded && <p className={c.ok} role="status">Questions file loaded. Ten questions, hidden until you reach them.</p>}
        </>
      )}
      {again && <p className={d.hint}>This attempt will be marked "after seeing the reference", because you have submitted this challenge before.</p>}
      <div className={d.deliverRow}>
        <button type="button" className={v.btnPrimary} disabled={qa && !loaded} onClick={begin}>{again ? 'Start another attempt' : 'Start the attempt'}</button>
        <span className={c.saved}>The clock starts when you press this.</span>
      </div>
    </>
  );
}

// ─── A submitted attempt: what was written, the rubric score, and (qa10) a note per question; all stay editable ───
function AttemptCard({ ch, attempt, number, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const { total, max, scored } = attemptScore(ch, attempt);
  const qa = ch.format === 'qa10';
  const notes = new Map((attempt.review || []).map((r) => [r.index, r.note]));
  const setScore = (key, weight, raw) => {
    const scores = { ...attempt.scores };
    if (raw === '' || !Number.isFinite(Number(raw))) delete scores[key]; else scores[key] = clampScore(weight, raw);
    run((p) => setScores(p, ch, attempt.id, { scores }, Date.now()));
  };
  const setNote = (index, note) => {
    const merged = new Map(notes);
    if (note.trim()) merged.set(index, note); else merged.delete(index);
    const review = [...merged].sort((a, b) => a[0] - b[0]).map(([i, n]) => ({ index: i, note: n }));
    run((p) => setScores(p, ch, attempt.id, { review }, Date.now()));
  };
  const bodyId = `att-${attempt.id}`;
  return (
    <li className={c.attempt}>
      <button type="button" className={c.attemptHead} aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((x) => !x)}>
        <span className={c.attemptName}>Attempt {number}</span>
        <span>{fmtDate(attempt.startedAt)}</span>
        {isOvertime(attempt, ch) && <span className={c.tag}>Over time</span>}
        {attempt.afterReveal && <span className={`${c.tag} ${c.tagAfter}`}>After seeing the reference</span>}
        {attempt.id.startsWith('r-') && <span className={c.tag}>Restored</span>}
        <span className={c.attemptTotal}>{scored ? `${total} / ${max}` : 'Not scored'}</span>
      </button>
      {open && (
        <div className={c.attemptBody} id={bodyId}>
          {qa ? (
            <div className={c.brief}>
              {attempt.questions.map((text, i) => {
                const a = attempt.qa.find((x) => x.index === i);
                return (
                  <div className={c.qaItem} key={i}>
                    <p className={c.qaQ}>{i + 1}. {text}</p>
                    <p className={c.qaA}>{a ? a.answer : 'Not answered.'}</p>
                    <label className={d.field}>
                      <span>Your review note for question {i + 1}</span>
                      <SavedText className={`${c.editor} ${c.small}`} value={notes.get(i) || ''} rows={2} label={`Review note for question ${i + 1}`} onSave={(t) => setNote(i, t)} />
                    </label>
                  </div>
                );
              })}
            </div>
          ) : (
            <div><p className={d.hint}>What you submitted</p><p className={c.answerText}>{attempt.answer?.trim() ? attempt.answer : 'Nothing was written.'}</p></div>
          )}
          <div>
            <p className={d.hint}>Score yourself on the rubric. Each box takes a whole number from 0 up to its weight.</p>
            <ul className={c.rubric}>
              {ch.rubric.map((r) => (
                <li key={r.key} className={c.rubricRow}>
                  <label htmlFor={`${bodyId}-${r.key}`}>{r.label}<span className={c.rubricOf}>out of {r.weight}</span></label>
                  <input id={`${bodyId}-${r.key}`} type="number" inputMode="numeric" min={0} max={r.weight} step={1} value={attempt.scores?.[r.key] ?? ''} onChange={(e) => setScore(r.key, r.weight, e.target.value)} />
                </li>
              ))}
            </ul>
            <p className={c.rubricTotal}><span>Total</span><span>{total} / {max}</span></p>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── Kept from a sync or import conflict ───
const KIND_TEXT = {
  submission: 'A different submitted version of an attempt',
  draft: 'A draft that was replaced',
  review: 'Earlier scores and notes',
  overflow: 'An attempt kept beyond the ten',
};
function excerpt(ch, a) {
  if (Array.isArray(a.qa)) return `${a.qa.length} of 10 questions answered`;
  const t = (a.answer || '').trim();
  return t ? (t.length > 140 ? `${t.slice(0, 140)}…` : t) : '';
}

function ArchiveEntry({ ch, entry, overflow, progress }) {
  const opt = restoreOption(progress, entry, overflow);
  const { total, max } = attemptScore(ch, entry.attempt);
  const hasScores = entry.attempt.scoredAt || Object.keys(entry.attempt.scores || {}).length > 0;
  const restore = () => {
    const r = run((p) => restoreConflict(p, entry.key, Date.now()));
    if (r?.refused) showToast(restoreRefusal(r.refused));
    else showToast(opt.kind === 'review' ? 'Scores and notes restored. The ones they replaced are kept below.' : opt.kind === 'draft' ? 'Draft restored. You can continue it above.' : 'Restored as an attempt. The kept copy stays here.');
  };
  return (
    <li className={c.archiveItem}>
      <p className={c.archiveWhat}>{KIND_TEXT[opt.kind]}</p>
      <p className={c.archiveMeta}>Set aside {fmtDate(entry.archivedAt)}{opt.kind !== 'review' && entry.attempt.startedAt ? ` · attempt started ${fmtDate(entry.attempt.startedAt)}` : ''}{hasScores ? ` · ${total} / ${max}` : ''}{opt.kind === 'review' && entry.attempt.review ? ` · ${entry.attempt.review.length} review notes` : ''}</p>
      {opt.kind !== 'review' && excerpt(ch, entry.attempt) && <p className={c.archiveExcerpt}>{excerpt(ch, entry.attempt)}</p>}
      {opt.done ? <p className={c.archiveDone}>Already restored.</p> : (
        <div className={d.deliverRow}>
          <button type="button" className={v.btnSoft} disabled={Boolean(opt.blocked)} onClick={restore}>{opt.label}</button>
          {opt.message && <span className={c.archiveNote}>{opt.message}</span>}
        </div>
      )}
    </li>
  );
}

export default function ChallengeDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const ch = idx.chById.get(id);
  const attempts = attemptsOf(progress, id);
  const state = challengeState(progress, id);
  const draft = attempts.find((a) => !a.submittedAt);
  const submitted = attempts.filter((a) => a.submittedAt);
  const atLimit = attempts.length >= 10;
  const revealed = canRevealReference(progress, id);
  // Materials show once the clock is running (an open attempt) or an attempt was submitted (to review against). CH6's are
  // preparation steps with nothing to read into, so they show at once.
  const showMaterials = Boolean(draft) || submitted.length > 0 || ch?.format === 'qa10';
  const { conflicts, overflow } = challengeArchive(progress, id);
  const archived = conflicts.length + overflow.length;
  const latestSubmitted = submitted.length ? submitted.reduce((a, b) => (Date.parse(b.submittedAt) > Date.parse(a.submittedAt) ? b : a)).id : null;
  if (!ch) return null;
  const phase = idx.phases.find((p) => p.id === ch.phase);

  return (
    <article className={d.root}>
      <header className={`${d.head} ${c.headStatic}`}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <div className={d.titleText}>
          <p className={d.crumb}>Practice challenge · {ch.id} · Phase {ch.phase}{phase ? ` · ${phase.name}` : ''}</p>
          <h2 id="detail-title" className={d.title}>{ch.title}</h2>
        </div>
        <p className={d.pills}>
          <span className={d.pill}>{TYPE_NAME[ch.type] || ch.type}</span>
          <span className={d.pill}>{ch.minutes} minutes</span>
          <span className={`${d.pill} ${state === 'draft' ? d.pl_active : ''}`}>{STATE_TEXT[state]}</span>
          <span className={d.pill}>{attempts.length} of 10 attempts</span>
        </p>
        <p className={c.label}>{CHALLENGE_LABEL}</p>
        <p className={c.limit}>These checks stop the reference appearing by accident in the app; they are not access control. Anyone can read the files in the site's source.</p>
      </header>

      <div className={d.body}>
        <section className={d.section} aria-labelledby="ch-brief">
          <h3 id="ch-brief" className={d.h}>The challenge</h3>
          <div className={c.brief}>
            <p className={c.objective}>{ch.objective}</p>
            <p>{ch.brief}</p>
          </div>
          <h4 className={d.h}>Best after</h4>
          <div className={v.chips}>{ch.bestAfter.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} />)}</div>
        </section>

        {showMaterials ? <ChallengeMaterials ch={ch} /> : (
          <section className={d.section} aria-labelledby="ch-materials-closed">
            <h3 id="ch-materials-closed" className={d.h}>Materials</h3>
            <p className={d.hint}>The materials appear when you start the attempt, so the clock covers reading them.</p>
          </section>
        )}

        <section className={d.section} aria-labelledby="ch-attempt">
          <h3 id="ch-attempt" className={d.h}>{draft ? 'Your attempt' : 'Start an attempt'}</h3>
          {draft && (ch.format === 'qa10' ? <QaDraft key={draft.id} ch={ch} attempt={draft} progress={progress} /> : <TextDraft key={draft.id} ch={ch} attempt={draft} />)}
          {!draft && atLimit && <p className={c.error} role="status">{LIMIT_MESSAGE}</p>}
          {!draft && !atLimit && <StartPanel key={`${id}-${attempts.length}`} ch={ch} again={submitted.length > 0} />}
        </section>

        {revealed ? <ChallengeReference ch={ch} progress={progress} /> : (
          <section className={d.section} aria-labelledby="ch-ref-closed">
            <h3 id="ch-ref-closed" className={d.h}>Reference</h3>
            <p className={d.hint}>The reference opens once you submit an attempt at this challenge. A draft does not open it.</p>
          </section>
        )}

        {submitted.length > 0 && (
          <section className={d.section} aria-labelledby="ch-attempts">
            <h3 id="ch-attempts" className={d.h}>Earlier attempts <span className={d.count}>{submitted.length} submitted</span></h3>
            <ul className={c.attempts}>
              {[...submitted].reverse().map((a, i) => (
                <AttemptCard key={a.id} ch={ch} attempt={a} number={submitted.length - i} defaultOpen={a.id === latestSubmitted} />
              ))}
            </ul>
          </section>
        )}

        {archived > 0 && (
          <section className={d.section} aria-labelledby="ch-archive">
            <h3 id="ch-archive" className={d.h}>Kept from a sync or import conflict <span className={d.count}>{archived}</span></h3>
            <p className={d.hint}>These versions were set aside when two copies of your progress disagreed, or when more than ten attempts were made. Restoring one never removes it from this list.</p>
            <ul className={c.archiveList}>
              {conflicts.map((e) => <ArchiveEntry key={e.key} ch={ch} entry={e} progress={progress} />)}
              {overflow.map((e) => <ArchiveEntry key={e.key} ch={ch} entry={e} overflow progress={progress} />)}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
