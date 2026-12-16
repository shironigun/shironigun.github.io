import { useMemo, useState } from 'react';
import { useMapData } from './mapData';
import { update } from './store';
import { pillarProgress, projectStatusOf, missingPrereqs } from './logic';
import Filters, { isFiltering } from './Filters';
import { PILLAR_ORDER, PILLAR_SHORT, StateIcon, STATE_NAME, Bar, pillarName, LEVEL_NAME } from './ui';
import { layerLabel, mapGrid, mapProjects } from './tabModel';
import s from './Roadmap.module.css';

export default function MapView({ ctx, selected }) {
  const { idx, progress, openItem, filters: f } = ctx;
  const [hover, setHover] = useState(null);
  const focus = hover || selected;

  const { states, visible } = useMapData(idx, progress, f);
  const layout = progress.prefs.layout === 'grid' ? 'grid' : 'spine';

  // Relationship of every node to the focused one, so dependencies read at a glance.
  const rel = useMemo(() => {
    if (!focus || !idx.byId.has(focus)) return null;
    const c = idx.byId.get(focus);
    const r = { [focus]: 'self' };
    c.prereqs.forEach((id) => { r[id] = 'needs'; });
    c.recommended.forEach((id) => { if (!r[id]) r[id] = 'helps'; });
    (idx.dependents.get(focus) || []).forEach((id) => { if (!r[id]) r[id] = 'unlocks'; });
    return r;
  }, [focus, idx]);

  const filtering = isFiltering(f);
  const grid = useMemo(() => mapGrid(idx), [idx]); // each cell is the shared sequence restricted to its phase and pillar
  const columns = PILLAR_ORDER.filter((p) => !f.pillars.length || f.pillars.includes(p));

  return (
    <div className={s.view}>
      <section className={s.intro} aria-labelledby="dest">
        <div className={s.introText}>
          <h2 id="dest" className={s.h2}>One profession, four mandatory pillars</h2>
          <p>{idx.meta.statement}</p>
          <p className={s.principle}>{idx.meta.principle}</p>
        </div>
        <ul className={s.pillarCards}>
          {idx.pillars.map((p) => {
            const pp = pillarProgress(idx, progress, p.id);
            return (
              <li key={p.id} className={`${s.pillarCard} ${s[`p_${p.id}`]}`}>
                <p className={s.pillarName}>{p.name}</p>
                <p className={s.pillarTarget}>{p.target}</p>
                <Bar value={pp.pct} label={`${p.name}: ${Math.round(pp.pct * 100)}%`} />
                <p className={s.pillarCount}>{pp.demonstrated} / {pp.total} demonstrated</p>
              </li>
            );
          })}
        </ul>
      </section>

      <Filters ctx={ctx} count={visible.size} />

      <ul className={s.legend} aria-label="Legend">
        {['available', 'active', 'locked', 'held', 'done'].map((st) => (
          <li key={st}><StateIcon state={st} /> {STATE_NAME[st]}</li>
        ))}
        <li><span className={`${s.relKey} ${s.rel_needs}`} /> Required first</li>
        <li><span className={`${s.relKey} ${s.rel_helps}`} /> Helps first</li>
        <li><span className={`${s.relKey} ${s.rel_unlocks}`} /> Unlocks</li>
      </ul>
      <div className={s.mapBar}>
        <p className={s.hint}>Solid branch: Essential. Dashed: Important or Specialised.</p>
        <div className={s.segmented} role="group" aria-label="Layout">
          <button type="button" aria-pressed={false} onClick={() => update((d) => { d.prefs.layout = 'canvas'; })}>Canvas</button>
          <button type="button" aria-pressed={layout === 'grid'} onClick={() => update((d) => { d.prefs.layout = 'grid'; })}>Grid</button>
        </div>
      </div>
      <nav className={s.phaseJump} aria-label="Jump to phase">
        {idx.phases.map((ph) => {
          const list = idx.competencies.filter((c) => c.phase === ph.id);
          const done = list.filter((c) => states[c.id] === 'done').length;
          return (
            <a key={ph.id} href={`#${layout === 'spine' ? 'phase' : 'grid-phase'}-${ph.id}`} className={s.jump}>
              <span className={s.jumpNum}>{ph.id}</span>
              <span className={s.jumpName}>{ph.name}</span>
              <span className={s.jumpCount}>{done}/{list.length}</span>
            </a>
          );
        })}
      </nav>


      {layout === 'grid' && (
      <div className={s.map} style={{ '--cols': columns.length }}>
        <div className={s.mapHead} aria-hidden="true">
          <span />
          {columns.map((p) => <span key={p} className={`${s.colHead} ${s[`p_${p}`]}`}>{PILLAR_SHORT[p]}</span>)}
        </div>
        {idx.phases.map((ph) => {
          const projects = mapProjects(idx, ph.id).map((x) => idx.projById.get(x.id)); // the project order (projSeq), not the file order
          const any = idx.competencies.some((c) => c.phase === ph.id && visible.has(c.id));
          if (filtering && !any) return null;
          return (
            <section key={ph.id} id={`grid-phase-${ph.id}`} className={s.phase} aria-labelledby={`ph-${ph.id}`}>
              <header className={s.phaseHead}>
                <h3 id={`ph-${ph.id}`}><span className={s.phaseNum}>Phase {ph.id}</span> {ph.name}</h3>
                <p className={s.phaseMeta}>About {ph.months} months · {ph.hours} h</p>
                <p className={s.phaseFocus}>{ph.focus}</p>
              </header>
              {columns.map((p) => {
                const list = grid.find((g) => g.phase === ph.id).cells[p].map((i) => idx.byId.get(i.id));
                return (
                  <div key={p} className={`${s.cell} ${s[`p_${p}`]}`}>
                    <h4 className={s.cellHead}>{pillarName(idx, p)}</h4>
                    {list.length === 0 && <p className={s.cellEmpty}>Nothing new this phase</p>}
                    <ul className={s.nodes}>
                      {list.map((c) => {
                        const st = states[c.id];
                        const r = rel?.[c.id];
                        const dim = (filtering && !visible.has(c.id)) || (rel && !r);
                        return (
                          <li key={c.id}>
                            <button
                              type="button"
                              className={[s.node, s[`st_${st}`], c.priority === 'E' ? s.essential : '', r ? s[`rel_${r}`] : '', dim ? s.dim : ''].join(' ')}
                              aria-label={`${c.id} ${c.title}. ${STATE_NAME[st]}. Target level ${c.target}, ${LEVEL_NAME[c.target]}. ${layerLabel(idx, idx.seq.byId.get(c.id).layer)}.${r && r !== 'self' ? ` ${r === 'needs' ? 'Required first' : r === 'helps' ? 'Helps first' : 'Unlocked by the selected competency'}.` : ''}`}
                              aria-current={selected === c.id ? 'true' : undefined}
                              onClick={() => openItem('c', c.id)}
                              onMouseEnter={() => setHover(c.id)}
                              onMouseLeave={() => setHover(null)}
                              onFocus={() => setHover(c.id)}
                              onBlur={() => setHover(null)}
                            >
                              <StateIcon state={st} validated={progress.comps[c.id]?.status === 'validated'} />
                              <span className={s.nodeText}>
                                <span className={s.nodeId}>{c.id}</span>
                                <span className={s.nodeTitle}>{c.title}</span>
                              </span>
                              <span className={s.nodeLayer} title={layerLabel(idx, idx.seq.byId.get(c.id).layer)}>{idx.seq.byId.get(c.id).layer ? `Layer ${idx.seq.byId.get(c.id).layer}` : 'No layer'}</span>
                              <span className={s.nodeLevel} aria-hidden="true">L{c.target}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
              {projects.length > 0 && !f.pillars.length && (
                <ul className={s.phaseProjects}>
                  {projects.map((p) => {
                    const ps = projectStatusOf(progress, p.id);
                    const locked = missingPrereqs(idx, progress, p.id).length > 0;
                    return (
                      <li key={p.id}>
                        <button type="button" className={`${s.projectBar} ${locked && ps === 'not-started' ? s.projectLocked : ''}`} onClick={() => openItem('p', p.id)}>
                          <span className={s.projectTag}>Project {p.id.slice(1)}</span>
                          <span className={s.projectName}>{p.name}</span>
                          <span className={s.projectState}>{ps === 'not-started' ? (locked ? 'Prerequisites not met' : 'Ready to start') : { 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Validated' }[ps]}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      )}
    </div>
  );
}
