import { useMemo } from 'react';
import { projectViews, stateOf } from './logic';
import { update } from './store';
import { Segmented } from './controls';
import ProjectsLine, { stateLabel } from './ProjectsLine';
import ProjectsBoard from './ProjectsBoard';
import s from './Projects.module.css';

const viewOptions = [{ value: 'line', label: 'Transit line' }, { value: 'board', label: 'Board' }];

// Projects: two views of one model. projectViews (logic.js) computes every project's state, blockers and progress
// once; the Transit line and the Board only draw it, so they can never disagree.
export default function ProjectsView({ ctx, selectedProject }) {
  const { idx, progress, openItem } = ctx;
  const views = useMemo(() => projectViews(idx, progress), [idx, progress]);
  const mode = progress.prefs.projView === 'board' ? 'board' : 'line';
  const setMode = (m) => update((d) => { d.prefs.projView = m; });
  const st = (id) => (idx.byId.has(id) ? stateOf(idx, progress, id) : null);
  const next = views.find((v) => v.isNext);
  const count = (k) => views.filter((v) => v.state === k).length;
  const summary = [
    `${count('counts')} of ${views.length} count`,
    count('ready') && `${count('ready')} ready`,
    count('active') && `${count('active')} in progress`,
    count('held') && `${count('held')} waiting on prerequisites`,
    count('locked') && `${count('locked')} locked`,
  ].filter(Boolean).join(' · ');
  return (
    <div className={s.page}>
      <header className={s.head}>
        <div className={s.headText}>
          <h1 className={s.title}>Projects</h1>
        </div>
        <div className={s.toggle}><Segmented label="View" value={mode} onChange={setMode} options={viewOptions} /></div>
      </header>
      <div className={s.status}>
        <p className={s.summary}>{summary}</p>
        {next && (
          <button type="button" className={s.nextLink} onClick={() => openItem('p', next.id)}>
            <span className={s.nextLabel}>Next</span> {next.id} · {next.project.name} <span className={s.nextState}>{stateLabel(next)}</span> <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
      {mode === 'line' ? <ProjectsLine ctx={ctx} views={views} stateOf={st} selectedProject={selectedProject} /> : <ProjectsBoard ctx={ctx} views={views} />}
    </div>
  );
}
