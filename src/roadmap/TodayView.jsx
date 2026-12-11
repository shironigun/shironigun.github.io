import { backupState, currentPhase, missingPrereqs, nextAction, pillarProgress, recommendations, satisfied, stateOf, stepsOf, totalMinutes, weekSummary, weeklyHistory } from './logic';
import { exportProgress, update } from './store';
import { PILLAR_ORDER, pillarName, PRIORITY_NAME } from './ui';
import { Glyph } from './canvas/nodes';
import { StepTracker } from './CompetencyDetail';
import { fmtMinutes } from './SessionLog';
import { readiness } from './LadderView';
import v from './Views.module.css';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const SHORT_PILLAR = { SF: 'Foundations', PM: 'Product', AI: 'Applied AI', EV: 'Evaluation', GV: 'Governance' };

export default function TodayView({ ctx }) {
  const { idx, progress, openItem, go, ladder } = ctx;
  const targetRung = ladder?.rungs.find((r) => r.id === progress.ladder?.target);
  const rr = targetRung && readiness(idx, progress, ladder, targetRung);
  const phase = currentPhase(idx, progress);
  const ph = idx.phases.find((p) => p.id === phase);
  const all = pillarProgress(idx, progress);
  const week = weekSummary(progress);
  const target = progress.meta.weeklyHours * 60;
  const recs = recommendations(idx, progress, 6).filter((c) => !progress.focus.includes(c.id)).slice(0, 5);
  // The first project that does not count yet: a held project (delivered before its prerequisites) is still next.
  const nextProject = idx.projects.find((p) => !satisfied(idx, progress, p.id));
  const backup = backupState(progress);
  const hist = weeklyHistory(progress, 12);
  const maxWeek = Math.max(target, ...hist.map((h) => h.minutes), 1);
  const logged = totalMinutes(progress);
  const recent8 = hist.slice(-8).reduce((a, h) => a + h.minutes, 0) / 8;
  const remaining = Math.max(0, idx.meta.hours * 60 - logged);
  const projection = recent8 > 0 ? new Date(Date.now() + (remaining / recent8) * 7 * 86400000) : null;
  const phaseList = idx.competencies.filter((c) => c.phase === phase);
  const phaseEssentialsLeft = phaseList.filter((c) => c.priority === 'E' && stateOf(idx, progress, c.id) !== 'done').length;

  const events = [
    ...(progress.sessions || []).map((s) => ({ t: s.date, text: `Logged ${fmtMinutes(s.minutes)} on ${idx.byId.get(s.ref)?.title || idx.projById.get(s.ref)?.name}`, ref: s.ref })),
    ...Object.entries(progress.comps).filter(([, e]) => ['demonstrated', 'validated'].includes(e.status) && e.updated).map(([id, e]) => ({ t: e.updated.slice(0, 10), text: `${e.status === 'validated' ? 'Validated' : 'Demonstrated'} ${idx.byId.get(id).title}`, ref: id, strong: true })),
  ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 8);

  return (
    <div className={v.page}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>Today</h1>
          <p className={v.pageSub}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · Phase {phase}: {ph.name}</p>
        </div>
        <button type="button" className={v.btnSecondary} onClick={() => go({ view: 'map' })}>Open the map</button>
      </header>

      {backup.level === 'warn' && (
        <div className={v.banner} role="status">
          <p><strong>{backup.days === null ? 'Your progress has never been backed up.' : `Last backup ${backup.days} days ago, with changes since.`}</strong> It lives only in this browser.</p>
          <button type="button" className={v.btnPrimary} onClick={() => exportProgress()}>Export backup</button>
        </div>
      )}

      <section className={v.kpis} aria-label="Key figures">
        <div className={v.kpi}><p className={v.kpiLabel}>Demonstrated</p><p className={v.kpiValue}>{all.demonstrated}<span>/{all.total}</span></p><p className={v.kpiSub}>{all.held ? `competencies with evidence · ${all.held} done, waiting on prerequisites` : 'competencies with evidence'}</p></div>
        <div className={v.kpi}><p className={v.kpiLabel}>This week</p><p className={v.kpiValue}>{(week.minutes / 60).toFixed(1)}<span> / {progress.meta.weeklyHours} h</span></p><div className={v.kpiMeter}><span style={{ width: `${Math.min(100, (week.minutes / target) * 100)}%` }} /></div></div>
        <div className={v.kpi}><p className={v.kpiLabel}>Current phase</p><p className={v.kpiValue}>{phase}<span>/{idx.phases.length}</span></p><p className={v.kpiSub}>{phaseEssentialsLeft} essential{phaseEssentialsLeft === 1 ? '' : 's'} left in {ph.name}</p></div>
        <div className={v.kpi}><p className={v.kpiLabel}>Next checkpoint</p><p className={v.kpiValueSm}>{nextProject ? nextProject.name : 'All delivered'}</p>
          {nextProject && <button type="button" className={v.linkBtn} onClick={() => openItem('p', nextProject.id)}>{missingPrereqs(idx, progress, nextProject.id).length ? `${missingPrereqs(idx, progress, nextProject.id).length} prerequisite${missingPrereqs(idx, progress, nextProject.id).length === 1 ? '' : 's'} to go` : 'Ready to start'}</button>}</div>
      </section>

      <p className={v.ladderLine}>
        {targetRung
          ? <>Career target: <strong>{targetRung.title}</strong> · learn {rr.met} of {rr.reqs.length} demonstrated · show {rr.shown} of {targetRung.show.length}. <button type="button" className={v.linkBtn} onClick={() => go({ view: 'ladder', at: targetRung.id })}>Open the rung</button></>
          : <>No career target yet. <button type="button" className={v.linkBtn} onClick={() => go({ view: 'ladder' })}>Pick a rung on the ladder</button> to see what it asks of you.</>}
      </p>

      <div className={v.twoCol}>
        <section className={v.section} aria-labelledby="t-focus">
          <h2 id="t-focus" className={v.h2}>Your focus <span className={v.count}>{progress.focus.length}/3</span></h2>
          {progress.focus.length === 0 && (
            <div className={v.emptyBox}>
              <p className={v.emptyTitle}>Nothing in focus yet</p>
              <p>Pick up to three competencies to work on now. Start with the first item in Next up.</p>
              {recs[0] && <button type="button" className={v.btnPrimary} onClick={() => update((d) => { d.focus = recs.slice(0, 3).map((c) => c.id); }, { toast: 'Added three competencies to your focus.' })}>Focus on the top 3</button>}
            </div>
          )}
          <ul className={v.focusCards}>
            {progress.focus.map((id) => {
              const c = idx.byId.get(id);
              const st = stepsOf(idx, progress, id);
              const na = nextAction(idx, progress, id);
              return (
                <li key={id} className={`${v.focusCard} ${v[`p_${c.pillar}`]}`}>
                  <div className={v.focusTop}>
                    <Glyph state={stateOf(idx, progress, id)} />
                    <div>
                      <p className={v.crumb}>{pillarName(idx, c.pillar)} · {c.id}</p>
                      <h3 className={v.focusTitle}>{c.title}</h3>
                    </div>
                  </div>
                  <StepTracker steps={st} compact />
                  <p className={v.focusNext}><span>Next</span> {na.text}</p>
                  <div className={v.focusActions}>
                    <button type="button" className={v.btnPrimary} onClick={() => openItem('c', id)}>Continue</button>
                    <button type="button" className={v.btnGhost} onClick={() => update((d) => { d.focus = d.focus.filter((x) => x !== id); })}>Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={v.section} aria-labelledby="t-next">
          <h2 id="t-next" className={v.h2}>Next up</h2>
          <p className={v.muted}>Unlocked and not yet demonstrated, earliest phase and essentials first.</p>
          <ol className={v.table}>
            {recs.map((c) => {
              const unlocks = idx.dependents.get(c.id)?.length || 0;
              return (
                <li key={c.id} className={`${v.row} ${v[`p_${c.pillar}`]}`}>
                  <span className={v.rowBar} aria-hidden="true" />
                  <button type="button" className={v.rowMain} onClick={() => openItem('c', c.id)}>
                    <span className={v.rowTitle}>{c.title}</span>
                    <span className={v.rowMeta}>{c.id} · {PRIORITY_NAME[c.priority]}{unlocks ? ` · unlocks ${unlocks}` : ''} · Phase {c.phase} · {c.hours} h</span>
                  </button>
                  <button type="button" className={v.btnSoft} disabled={progress.focus.length >= 3} onClick={() => update((d) => { d.focus = [...d.focus, c.id]; }, { toast: `Added ${c.title} to your focus.` })}>Add to focus</button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className={v.twoCol}>
        <section className={v.section} aria-labelledby="t-pace">
          <h2 id="t-pace" className={v.h2}>Pace</h2>
          <p className={v.muted}>{logged ? `${fmtMinutes(logged)} logged in total.` : 'Log sessions from any competency to see your pace.'} {projection ? `At your last 8 weeks' pace you would finish around ${projection.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.` : ''}</p>
          <div className={v.bars} role="img" aria-label={`Hours per week for the last 12 weeks: ${hist.map((h) => (h.minutes / 60).toFixed(1)).join(', ')}. Weekly target ${progress.meta.weeklyHours} hours.`}>
            <span className={v.target} style={{ bottom: `${(target / maxWeek) * 100}%` }} />
            {hist.map((h) => <span key={h.week} className={v.bar} style={{ height: `${(h.minutes / maxWeek) * 100}%` }} title={`Week of ${fmtDate(h.week)}: ${fmtMinutes(h.minutes)}`} />)}
          </div>
          <label className={v.inlineField}>
            <span>Weekly target</span>
            <input type="number" min="2" max="40" value={progress.meta.weeklyHours} onChange={(e) => update((d) => { d.meta.weeklyHours = Math.min(40, Math.max(2, Number(e.target.value) || 15)); })} />
            <span>hours</span>
          </label>
        </section>

        <section className={v.section} aria-labelledby="t-hist">
          <h2 id="t-hist" className={v.h2}>Recent activity</h2>
          {events.length === 0 ? <p className={v.muted}>Your first logged session or Demonstrated competency will appear here.</p> : (
            <ul className={v.history}>
              {events.map((e, i) => (
                <li key={`${e.t}-${i}`}>
                  <span className={v.histDate}>{fmtDate(e.t)}</span>
                  <button type="button" className={`${v.linkBtn} ${e.strong ? v.histStrong : ''}`} onClick={() => openItem(idx.projById.has(e.ref) ? 'p' : 'c', e.ref)}>{e.text}</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={v.section} aria-labelledby="t-matrix">
        <h2 id="t-matrix" className={v.h2}>Progress by pillar and phase</h2>
        <p className={v.muted}>Each cell fills as competencies are demonstrated. Select a cell to open the map at that phase.</p>
        <div className={v.matrixWrap}>
          <table className={v.matrix}>
            <colgroup><col className={v.matrixLabel} />{idx.phases.map((p) => <col key={p.id} />)}<col /></colgroup>
            <thead><tr><th scope="col"><span className="visually-hidden">Pillar</span></th>{idx.phases.map((p) => <th key={p.id} scope="col"><span className={v.longLabel}>Phase {p.id}</span><span className={v.shortLabel}><span aria-hidden="true">P{p.id}</span><span className="visually-hidden">Phase {p.id}</span></span></th>)}<th scope="col"><span className={v.longLabel}>Total</span><span className={v.shortLabel}><span aria-hidden="true">All</span><span className="visually-hidden">Total</span></span></th></tr></thead>
            <tbody>
              {PILLAR_ORDER.map((p) => {
                const pp = pillarProgress(idx, progress, p);
                return (
                  <tr key={p} className={v[`p_${p}`]}>
                    <th scope="row"><span className={v.rowBar} aria-hidden="true" /><span className={v.longLabel}>{pillarName(idx, p)}</span><span className={v.shortLabel}>{SHORT_PILLAR[p]}</span></th>
                    {idx.phases.map((phx) => {
                      const list = idx.competencies.filter((c) => c.pillar === p && c.phase === phx.id);
                      const done = list.filter((c) => stateOf(idx, progress, c.id) === 'done').length;
                      return (
                        <td key={phx.id}>
                          {list.length ? (
                            <button type="button" className={v.cell} style={{ '--fill': `${(done / list.length) * 100}%` }} onClick={() => go({ view: 'map' })} aria-label={`${pillarName(idx, p)}, phase ${phx.id}: ${done} of ${list.length} demonstrated`}>
                              {done}/{list.length}
                            </button>
                          ) : <span className={v.cellEmpty} aria-label="None">·</span>}
                        </td>
                      );
                    })}
                    <td className={v.cellTotal}>{pp.demonstrated}/{pp.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
