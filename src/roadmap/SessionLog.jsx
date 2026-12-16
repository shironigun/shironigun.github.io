import { useState } from 'react';
import { newId, update } from './store';
import v from './Views.module.css';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmtMinutes = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const fmtDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Log study time against a competency or project. Feeds weekly pace and history on Overview.
export default function SessionLog({ progress, refId, compact }) {
  const [minutes, setMinutes] = useState('60');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const list = (progress.sessions || []).filter((x) => x.ref === refId).sort((a, b) => b.date.localeCompare(a.date));
  const total = list.reduce((a, x) => a + x.minutes, 0);

  const add = (e) => {
    e.preventDefault();
    const m = Math.round(Number(minutes));
    if (!Number.isFinite(m) || m <= 0 || m > 1440) return;
    update((d) => {
      if (refId === '__proto__' || refId === 'constructor' || refId === 'prototype') return;
      d.sessions = [...(d.sessions || []), { id: newId(), date, minutes: m, note: note.trim().slice(0, 500), ref: refId }];
      if (d.comps[refId] && d.comps[refId].status === 'not-started') d.comps[refId].status = 'in-progress';
      if (!d.comps[refId] && !/^P\d+$/.test(refId)) d.comps[refId] = { status: 'in-progress', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false };
    }, { toast: `Logged ${fmtMinutes(m)}.`, undo: true });
    setNote('');
  };

  return (
    <div className={v.sessions}>
      <form className={v.sessionForm} onSubmit={add} aria-label="Log a study session">
        <label><span>Date</span><input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required /></label>
        <label><span>Minutes</span><input type="number" inputMode="numeric" min="5" max="1440" step="5" value={minutes} onChange={(e) => setMinutes(e.target.value)} required /></label>
        <label className={v.sessionNote}><span>Note (optional)</span><input type="text" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="What you did" /></label>
        <button type="submit" className={v.btnSecondary}>Log session</button>
      </form>
      {!compact && list.length > 0 && (
        <>
          <p className={v.muted}>{list.length} session{list.length === 1 ? '' : 's'} · {fmtMinutes(total)} in total</p>
          <ul className={v.sessionList}>
            {list.slice(0, 8).map((x) => (
              <li key={x.id}>
                <span className={v.sessionDate}>{fmtDate(x.date)}</span>
                <span className={v.sessionMin}>{fmtMinutes(x.minutes)}</span>
                <span className={v.sessionText}>{x.note}</span>
                <button type="button" className={v.linkBtn} aria-label={`Delete the session on ${fmtDate(x.date)}`} onClick={() => update((d) => { d.sessions = d.sessions.filter((y) => y.id !== x.id); }, { toast: 'Session deleted.', undo: true })}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
