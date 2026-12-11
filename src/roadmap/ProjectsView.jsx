import { useMemo } from 'react';
import { practicalItems, projectSummary, projectViews, stateOf } from './logic';
import { update } from './store';
import { Segmented } from './controls';
import ProjectsLine, { stateLabel } from './ProjectsLine';
import ProjectsBoard from './ProjectsBoard';
import s from './Projects.module.css';

const viewOptions = [{ value: 'line', label: 'Transit line' }, { value: 'board', label: 'Board' }];

// Projects: two views of one model. projectViews (logic.js) computes every project's state, blockers and progress and
// practicalItems adds the practice challenges (each with its own lifecycle); the Transit line, the Board and this
// header only draw them, so they can never disagree.
export default function ProjectsView({ ctx, selectedProject, selectedChallenge }) {
  const { idx, progress, openItem } = ctx;
  const views = useMemo(() => projectViews(idx, progress), [idx, progress]);
  const items = useMemo(() => practicalItems(idx, progress, views), [idx, progress, views]);
  const mode = progress.prefs.projView === 'board' ? 'board' : 'line';
  const setMode = (m) => update((d) => { d.prefs.projView = m; });
  const st = (id) => (idx.byId.has(id) ? stateOf(idx, progress, id) : null);
  const next = views.find((v) => v.isNext);
  const summary = projectSummary(views, items.filter((it) => it.kind === 'challenge'));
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
      {mode === 'line' ? <ProjectsLine ctx={ctx} views={views} items={items} stateOf={st} selectedProject={selectedProject} selectedChallenge={selectedChallenge} /> : <ProjectsBoard ctx={ctx} views={views} items={items} />}
    </div>
  );
}
