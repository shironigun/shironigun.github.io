import { isHeld, missingPrereqs, projectStatusOf, satisfied, textKey, minutesOn } from './logic';
import { fmtMinutes } from './SessionLog';
import { pillarName } from './ui';
import v from './Views.module.css';

const NAMES = { 'not-started': 'Not started', 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Validated' };

// Projects as a timeline of checkpoints across the six phases, mirroring the map's spine.
export default function ProjectsView({ ctx }) {
  const { idx, progress, openItem } = ctx;
  return (
    <div className={v.page}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>Projects</h1>
          <p className={v.pageSub}>Five checkpoints that join the four pillars. Each opens once its prerequisites are done, with their own prerequisites, and each leaves portfolio evidence.</p>
        <p className={v.pageSub}>Coding agents may write the code and the tests. You own the problem, the design, the acceptance criteria, the evaluation and the review, and you can explain what was built, why it works, how it can fail and how you checked it.</p>
        </div>
      </header>
      <ol className={v.timeline}>
        {idx.projects.map((p) => {
          const status = projectStatusOf(progress, p.id);
          const missing = missingPrereqs(idx, progress, p.id);
          const met = p.prereqs.length - missing.length;
          const done = p.deliverables.filter((d) => progress.projects[p.id]?.deliverables?.[textKey(d)]).length;
          const held = isHeld(idx, progress, p.id);
          const locked = missing.length > 0 && !held;
          const counts = satisfied(idx, progress, p.id); // delivered and its whole chain satisfied
          const pillars = [...new Set(p.competencies.map((c) => c.slice(0, 2)))];
          const logged = minutesOn(progress, p.id);
          return (
            <li key={p.id} className={`${v.tlItem} ${locked ? v.tlLocked : ''} ${counts ? v.tlDone : ''} ${held ? v.tlHeld : ''}`}>
              <div className={v.tlAxis}><span className={v.tlPhase}>Phase {p.phase}</span><span className={v.tlDiamond} aria-hidden="true"><span>{p.id.slice(1)}</span></span></div>
              <button type="button" className={v.tlCard} onClick={() => openItem('p', p.id)}>
                <span className={v.tlTag}>Checkpoint P{p.id.slice(1)} · {NAMES[status]}{held ? ' · done, waiting on prerequisites' : locked ? ' · locked' : ''} · about {p.hours} h</span>
                <span className={v.tlName}>{p.name}</span>
                <span className={v.tlSummary}>{p.summary}</span>
                <span className={v.tlMeters}>
                  <span className={v.tlMeter}><span className={v.tlMeterLabel}>Prerequisites {met}/{p.prereqs.length}</span><span className={v.segments}>{p.prereqs.map((x, i) => <span key={x} className={i < met ? v.segOn : ''} />)}</span></span>
                  <span className={v.tlMeter}><span className={v.tlMeterLabel}>Deliverables {done}/{p.deliverables.length}</span><span className={v.segments}>{p.deliverables.map((x, i) => <span key={x} className={i < done ? v.segOn : ''} />)}</span></span>
                </span>
                <span className={v.tlFoot}>{pillars.map((x) => pillarName(idx, x)).join(' · ')}{logged ? ` · ${fmtMinutes(logged)} logged` : ''}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
