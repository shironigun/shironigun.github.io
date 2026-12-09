import { STATUS_ORDER, currentPhase, missingPrereqs, pillarProgress, projectStatusOf, recommendations, stateOf, statusOf } from './logic';
import { Bar, Chip, PILLAR_ORDER, STATUS_NAME, pillarName } from './ui';
import s from './Roadmap.module.css';

function Segments({ p }) {
  const segs = STATUS_ORDER.filter((x) => x !== 'not-started').map((key) => ({ key, pct: p.counts[key] / p.total }));
  return <Bar segments={segs} label={STATUS_ORDER.map((x) => `${STATUS_NAME[x]} ${p.counts[x]}`).join(', ')} />;
}

export default function Overview({ ctx }) {
  const { idx, progress, openItem } = ctx;
  const st = (x) => (idx.byId.has(x) ? stateOf(idx, progress, x) : null);
  const phase = currentPhase(idx, progress);
  const ph = idx.phases.find((p) => p.id === phase);
  const next = recommendations(idx, progress, 5);
  const active = idx.competencies.filter((c) => ['in-progress', 'resources-done', 'exercise-done'].includes(statusOf(progress, c.id)));
  const blocked = [...new Set([...progress.focus, ...active.map((c) => c.id)])]
    .map((id) => ({ id, missing: missingPrereqs(idx, progress, id) }))
    .filter((x) => x.missing.length);
  const all = pillarProgress(idx, progress);
  const phaseList = idx.competencies.filter((c) => c.phase === phase);
  const phaseDone = phaseList.filter((c) => st(c.id) === 'done').length;

  return (
    <div className={s.view}>
      <div className={s.overviewGrid}>
        <section className={s.panel} aria-labelledby="ov-focus">
          <h2 id="ov-focus" className={s.h2}>Current focus</h2>
          {progress.focus.length === 0
            ? <p className={s.muted}>Nothing pinned. Open a competency and choose "Add to current focus" (up to three).</p>
            : <div className={s.chipsCol}>{progress.focus.map((id) => <Chip key={id} idx={idx} progress={progress} id={id} onOpen={openItem} stateOf={st} />)}</div>}
          <h3 className={s.h3}>Next recommended</h3>
          <p className={s.muted}>Unlocked and not yet demonstrated: work in progress first, then the earliest phase, then Essentials, then what unlocks the most.</p>
          <ol className={s.nextList}>
            {next.map((c) => (
              <li key={c.id}>
                <Chip idx={idx} progress={progress} id={c.id} onOpen={openItem} stateOf={st} />
                <span className={s.muted}>Phase {c.phase} · about {c.hours} h · {STATUS_NAME[statusOf(progress, c.id)]}</span>
              </li>
            ))}
          </ol>
          {blocked.length > 0 && (
            <>
              <h3 className={s.h3}>Missing prerequisites</h3>
              <ul className={s.blockedList}>
                {blocked.map((b) => (
                  <li key={b.id}>
                    <Chip idx={idx} progress={progress} id={b.id} onOpen={openItem} stateOf={st} />
                    <span className={s.muted}> needs </span>
                    {b.missing.map((m) => <Chip key={m} idx={idx} progress={progress} id={m} onOpen={openItem} stateOf={st} />)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className={s.panel} aria-labelledby="ov-phase">
          <h2 id="ov-phase" className={s.h2}>Phase {phase}: {ph.name}</h2>
          <p>{ph.focus}</p>
          <p className={s.muted}>About {ph.months} months · {phaseDone} of {phaseList.length} competencies demonstrated</p>
          <Bar value={phaseList.length ? phaseDone / phaseList.length : 0} label={`Phase ${phase}: ${phaseDone} of ${phaseList.length}`} />
          <h3 className={s.h3}>Projects</h3>
          <ul className={s.projectMini}>
            {idx.projects.map((p) => (
              <li key={p.id}>
                <Chip idx={idx} progress={progress} id={p.id} onOpen={openItem} />
                <span className={s.muted}>Phase {p.phase} · {projectStatusOf(progress, p.id).replace('-', ' ')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={s.panel} aria-labelledby="ov-progress">
        <h2 id="ov-progress" className={s.h2}>Progress</h2>
        <p className={s.muted}>Demonstrated needs the exercise done, every criterion met and evidence recorded. Resources completed shows reading, not capability.</p>
        <div className={s.progressRow}>
          <p className={s.progressName}>Overall</p>
          <Segments p={all} />
          <p className={s.progressNum}>{all.demonstrated} / {all.total}</p>
        </div>
        {PILLAR_ORDER.map((p) => {
          const pp = pillarProgress(idx, progress, p);
          return (
            <div key={p} className={s.progressRow}>
              <p className={`${s.progressName} ${s[`p_${p}`]}`}>{pillarName(idx, p)}</p>
              <Segments p={pp} />
              <p className={s.progressNum}>{pp.demonstrated} / {pp.total}</p>
            </div>
          );
        })}
        <ul className={s.legend}>
          {STATUS_ORDER.filter((x) => x !== 'not-started').map((x) => <li key={x}><span className={`${s.segKey} ${s[`seg_${x}`]}`} /> {STATUS_NAME[x]}: {all.counts[x]}</li>)}
          <li><span className={s.segKey} /> Not started: {all.counts['not-started']}</li>
        </ul>
      </section>
    </div>
  );
}
