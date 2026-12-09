import { missingPrereqs, projectStatusOf, stateOf, textKey } from './logic';
import { update } from './store';
import { Chip } from './ui';
import { Checkbox } from './controls';
import SessionLog from './SessionLog';
import v from './Views.module.css';

const NAMES = { 'not-started': 'Not started', 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Independently validated' };

export default function ProjectDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const p = idx.projById.get(id);
  const entry = progress.projects[id] || {};
  const status = projectStatusOf(progress, id);
  const missing = missingPrereqs(idx, progress, id);
  const st = (x) => (idx.byId.has(x) ? stateOf(idx, progress, x) : null);
  const delivered = p.deliverables.filter((d) => entry.deliverables?.[textKey(d)]).length;
  const allDelivered = delivered === p.deliverables.length;
  const hasLink = Boolean(entry.link?.trim());
  const steps = [missing.length === 0, delivered > 0, allDelivered, hasLink, ['delivered', 'validated'].includes(status)];

  const edit = (fn, opts) => update((d) => {
    d.projects[id] = { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...d.projects[id] };
    const x = d.projects[id];
    fn(x);
    const ok = p.deliverables.every((t) => x.deliverables[textKey(t)]) && x.link.trim();
    if (['delivered', 'validated'].includes(x.status) && !ok) x.status = 'in-progress';
    if (x.status === 'not-started' && Object.keys(x.deliverables).length) x.status = 'in-progress';
  }, opts);

  return (
    <article className={v.detail}>
      <header className={v.detailHead}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <p className={v.crumb}>Project checkpoint P{p.id.slice(1)} · Phase {p.phase} · about {p.hours} h</p>
        <h2 id="detail-title" className={v.detailTitle}>{p.name}</h2>
        <ol className={v.steps} aria-label="Project steps">
          {['Prerequisites', 'Started', 'Deliverables', 'Link', 'Delivered'].map((n, i) => (
            <li key={n} className={steps[i] ? v.stepOn : ''}><span className={v.stepDot} aria-hidden="true">{steps[i] ? '✓' : i + 1}</span><span className={v.stepLabel}>{n}<span className="visually-hidden">{steps[i] ? ': done' : ': to do'}</span></span></li>
          ))}
        </ol>
        <p className={v.headMeta}>{NAMES[status]}</p>
      </header>

      <div className={v.panel}>
        <p>{p.summary}</p>
        {p.forYou && <div className={v.calloutYou}><p className={v.calloutLabel}>For you</p><p>{p.forYou}</p></div>}
        {missing.length > 0 && (
          <div className={v.lockNote} role="note">
            <p><strong>Opens when these have their exercise done.</strong> You can plan it now.</p>
            <div className={v.chips}>{missing.map((m) => <Chip key={m} idx={idx} progress={progress} id={m} onOpen={openItem} stateOf={st} />)}</div>
          </div>
        )}
        <h3 className={v.h3}>Learning outcomes</h3>
        <ul className={v.list}>{p.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className={v.h3}>Scope</h3>
        <p>{p.scope}</p>
        <h3 className={v.h3}>Deliverables <span className={v.count}>{delivered} / {p.deliverables.length}</span></h3>
        <ul className={v.checklist}>
          {p.deliverables.map((d) => (
            <li key={d}>
              <Checkbox checked={Boolean(entry.deliverables?.[textKey(d)])} onChange={() => edit((x) => { const k = textKey(d); if (x.deliverables[k]) delete x.deliverables[k]; else x.deliverables[k] = true; })}>{d}</Checkbox>
            </li>
          ))}
        </ul>
        <label className={v.field}>
          <span>Link to the project (repository or document)</span>
          <input type="text" value={entry.link || ''} onChange={(e) => edit((x) => { x.link = e.target.value; })} placeholder="https://" />
        </label>
        <div className={v.demoRow}>
          <button type="button" className={v.btnPrimary} disabled={!allDelivered || !hasLink || ['delivered', 'validated'].includes(status)}
            onClick={() => edit((x) => { x.status = 'delivered'; }, { toast: `Delivered: ${p.name}.`, undo: true })}>
            {['delivered', 'validated'].includes(status) ? 'Delivered' : 'Mark as Delivered'}
          </button>
          {(!allDelivered || !hasLink) && <span className={v.muted}>Needs every deliverable ticked and a link to the work.</span>}
        </div>
        {['delivered', 'validated'].includes(status) && (
          <label className={v.field}>
            <span>Reviewed by (for Independently validated)</span>
            <input type="text" value={entry.validatedBy || ''} onChange={(e) => update((d) => { d.projects[id].validatedBy = e.target.value; d.projects[id].status = e.target.value.trim() ? 'validated' : 'delivered'; })} />
          </label>
        )}
        <h3 className={v.h3}>How it is judged</h3>
        <ul className={v.list}>{p.criteria.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className={v.h3}>Evidence of independent work</h3>
        <p>{p.independence}</p>
        <h3 className={v.h3}>Portfolio artefacts</h3>
        <ul className={v.list}>{p.portfolio.map((o) => <li key={o}>{o}</li>)}</ul>
        <h3 className={v.h3}>Sessions</h3>
        <SessionLog progress={progress} refId={id} />
        <h3 className={v.h3}>Required first</h3>
        <div className={v.chips}>{p.prereqs.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div>
        <h3 className={v.h3}>Competencies it applies</h3>
        <div className={v.chips}>{p.competencies.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div>
      </div>
    </article>
  );
}
