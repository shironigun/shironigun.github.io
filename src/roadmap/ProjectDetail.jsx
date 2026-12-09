import { PROJECT_STATUSES, missingPrereqs, projectStatusOf, stateOf, textKey } from './logic';
import { update } from './store';
import { Chip } from './ui';
import s from './Roadmap.module.css';

const NAMES = { 'not-started': 'Not started', 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Independently validated' };

export default function ProjectDetail({ ctx, id }) {
  const { idx, progress, openItem } = ctx;
  const p = idx.projById.get(id);
  const entry = progress.projects[id] || {};
  const status = projectStatusOf(progress, id);
  const missing = missingPrereqs(idx, progress, id);
  const st = (x) => (idx.byId.has(x) ? stateOf(idx, progress, x) : null);
  const delivered = p.deliverables.filter((d) => entry.deliverables?.[textKey(d)]).length;
  const allDelivered = delivered === p.deliverables.length;

  const edit = (fn) => update((d) => {
    d.projects[id] = { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...d.projects[id] };
    fn(d.projects[id]);
  });

  const reason = (next) => {
    if ((next === 'delivered' || next === 'validated') && !allDelivered) return 'Tick every deliverable first.';
    if (next === 'validated' && !entry.validatedBy?.trim()) return 'Name who reviewed it first.';
    return null;
  };

  return (
    <article className={s.detail}>
      <header className={s.detailHead}>
        <p className={s.detailKicker}>Project {p.id.slice(1)} · Phase {p.phase}</p>
        <h2 id="detail-title" className={s.detailTitle}>{p.name}</h2>
        <p>{p.summary}</p>
      </header>

      <section className={s.block} aria-label="Your progress">
        <div className={s.statusRow}>
          <label className={s.field}>
            <span>Status</span>
            <select value={status} onChange={(e) => { if (!reason(e.target.value)) edit((x) => { x.status = e.target.value; }); }}>
              {PROJECT_STATUSES.map((x) => <option key={x} value={x} disabled={Boolean(reason(x)) && x !== status}>{NAMES[x]}{reason(x) && x !== status ? ' (not yet)' : ''}</option>)}
            </select>
          </label>
        </div>
        {missing.length > 0 && (
          <div className={s.warn} role="note">
            <p><strong>Prerequisites not met yet:</strong></p>
            <div className={s.chips}>{missing.map((m) => <Chip key={m} idx={idx} progress={progress} id={m} onOpen={openItem} stateOf={st} />)}</div>
          </div>
        )}
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>Learning outcomes</h3>
        <ul className={s.list}>{p.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className={s.h3}>Scope</h3>
        <p>{p.scope}</p>
        <h3 className={s.h3}>Deliverables <span className={s.count}>{delivered} / {p.deliverables.length}</span></h3>
        <ul className={s.checklist}>
          {p.deliverables.map((d) => (
            <li key={d}>
              <label className={s.checkRow}>
                <input
                  type="checkbox"
                  checked={Boolean(entry.deliverables?.[textKey(d)])}
                  onChange={() => edit((x) => {
                    const k = textKey(d);
                    if (x.deliverables[k]) delete x.deliverables[k]; else x.deliverables[k] = true;
                    if (x.status === 'delivered' || x.status === 'validated') if (!p.deliverables.every((t) => x.deliverables[textKey(t)])) x.status = 'in-progress';
                  })}
                />
                <span>{d}</span>
              </label>
            </li>
          ))}
        </ul>
        <h3 className={s.h3}>How it is judged</h3>
        <ul className={s.list}>{p.criteria.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className={s.h3}>Evidence of independent work</h3>
        <p>{p.independence}</p>
        <h3 className={s.h3}>Portfolio artefacts</h3>
        <ul className={s.list}>{p.portfolio.map((o) => <li key={o}>{o}</li>)}</ul>
        <label className={s.field}>
          <span>Link to the project</span>
          <input type="text" value={entry.link || ''} onChange={(e) => edit((x) => { x.link = e.target.value; })} placeholder="Repository or document" />
        </label>
        <label className={s.field}>
          <span>Reviewed by (for Independently validated)</span>
          <input type="text" value={entry.validatedBy || ''} onChange={(e) => edit((x) => { x.validatedBy = e.target.value; })} />
        </label>
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>Required first</h3>
        <div className={s.chips}>{p.prereqs.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div>
        {p.recommended.length > 0 && (<><h3 className={s.h3}>Helps to have first</h3><div className={s.chips}>{p.recommended.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
        <h3 className={s.h3}>Competencies it applies</h3>
        <div className={s.chips}>{p.competencies.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div>
      </section>
    </article>
  );
}
