import { missingPrereqs, projectStatusOf, textKey } from './logic';
import s from './Roadmap.module.css';

export default function ProjectsView({ ctx }) {
  const { idx, progress, openItem } = ctx;
  return (
    <div className={s.view}>
      <header className={s.viewHead}>
        <h2 className={s.h2}>Projects</h2>
        <p>Five projects tie the four pillars together. Each is introduced once its prerequisites are in place, and each produces portfolio evidence.</p>
      </header>
      <ol className={s.projectGrid}>
        {idx.projects.map((p) => {
          const status = projectStatusOf(progress, p.id);
          const missing = missingPrereqs(idx, progress, p.id);
          const done = p.deliverables.filter((d) => progress.projects[p.id]?.deliverables?.[textKey(d)]).length;
          return (
            <li key={p.id} className={s.projectCard}>
              <p className={s.detailKicker}>Project {p.id.slice(1)} · Phase {p.phase}</p>
              <h3 className={s.projectCardTitle}>{p.name}</h3>
              <p>{p.summary}</p>
              <p className={s.muted}>
                {status.replace('-', ' ')} · {done} of {p.deliverables.length} deliverables
                {missing.length > 0 && status === 'not-started' ? ` · needs ${missing.join(', ')}` : ''}
              </p>
              <p className={s.muted}>Pillars: {[...new Set(p.competencies.map((c) => c.slice(0, 2)))].join(', ')}</p>
              <button type="button" className={s.secondaryBtn} onClick={() => openItem('p', p.id)}>Open project</button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
