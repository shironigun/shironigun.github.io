import { ExternalIcon } from '../components/Icons';
import { STATUS_ORDER, blockReason, criteriaState, missingPrereqs, stateOf, statusOf, textKey, rank } from './logic';
import { update } from './store';
import { BASELINE, Chip, CostBadge, LEVEL_NAME, PRIORITY_NAME, STATUS_NAME, TIER_NAME, pillarName } from './ui';
import s from './Roadmap.module.css';

const now = () => new Date().toISOString();

export default function CompetencyDetail({ ctx, id }) {
  const { idx, progress, openItem } = ctx;
  const c = idx.byId.get(id);
  const entry = progress.comps[id] || {};
  const status = statusOf(progress, id);
  const missing = missingPrereqs(idx, progress, id);
  const crit = criteriaState(progress, c);
  const st = (x) => stateOf(idx, progress, x);
  const path = idx.paths.find((p) => p.competencies.includes(id));
  const focused = progress.focus.includes(id);

  const edit = (fn) => update((d) => {
    d.comps[id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', ...d.comps[id] };
    fn(d.comps[id], d);
    d.comps[id].updated = now();
  });

  const setStatus = (next) => {
    if (blockReason(idx, progress, id, next)) return;
    edit((e) => { e.status = next; });
  };

  // Lowering below Demonstrated is always allowed; unticking a criterion drops a
  // Demonstrated status back to Exercise completed, so the two can never disagree.
  const toggleCriterion = (text) => edit((e) => {
    const k = textKey(text);
    if (e.criteria[k]) delete e.criteria[k]; else e.criteria[k] = true;
    if (rank(e.status) >= rank('demonstrated') && !c.criteria.every((t) => e.criteria[textKey(t)])) e.status = 'exercise-done';
  });

  const byTier = ['core', 'recommended', 'optional'].map((t) => ({ t, items: c.learn.filter((l) => l.tier === t) })).filter((g) => g.items.length);
  const dependents = idx.dependents.get(id) || [];
  const projects = idx.projectsOf.get(id) || [];

  return (
    <article className={s.detail}>
      <header className={s.detailHead}>
        <p className={`${s.detailKicker} ${s[`p_${c.pillar}`]}`}>{c.id} · {pillarName(idx, c.pillar)} · {c.group}</p>
        <h2 id="detail-title" className={s.detailTitle}>{c.title}</h2>
        <ul className={s.facts}>
          <li><span>Target</span> L{c.target} {LEVEL_NAME[c.target]}</li>
          <li><span>Priority</span> {PRIORITY_NAME[c.priority]}</li>
          <li><span>Phase</span> {c.phase}. {idx.phases.find((p) => p.id === c.phase)?.name}</li>
          <li><span>Estimate</span> about {c.hours} h</li>
        </ul>
      </header>

      <section className={s.block} aria-label="Your progress">
        <div className={s.statusRow}>
          <label className={s.field}>
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_ORDER.map((x) => {
                const why = blockReason(idx, progress, id, x);
                return <option key={x} value={x} disabled={Boolean(why) && x !== status}>{STATUS_NAME[x]}{why && x !== status ? ' (not yet)' : ''}</option>;
              })}
            </select>
          </label>
          <label className={s.field}>
            <span>Your baseline</span>
            <select value={progress.baseline[id] ?? 0} onChange={(e) => update((d) => { d.baseline[id] = Number(e.target.value); })}>
              {BASELINE.map((b, i) => <option key={b} value={i}>{b}</option>)}
            </select>
          </label>
          <button
            type="button"
            className={s.secondaryBtn}
            aria-pressed={focused}
            disabled={!focused && progress.focus.length >= 3}
            onClick={() => update((d) => { d.focus = focused ? d.focus.filter((x) => x !== id) : [...d.focus, id]; })}
          >
            {focused ? 'Remove from focus' : progress.focus.length >= 3 ? 'Focus is full (3)' : 'Add to current focus'}
          </button>
        </div>
        {rank(status) < rank('demonstrated') && (
          <p className={s.ruleNote}>
            {blockReason(idx, progress, id, 'demonstrated') || 'Ready to mark as Demonstrated.'} Finishing courses never counts as Demonstrated on its own.
          </p>
        )}
        {missing.length > 0 && (
          <div className={s.warn} role="note">
            <p><strong>Missing prerequisites.</strong> These need at least their exercise completed first:</p>
            <div className={s.chips}>{missing.map((m) => <Chip key={m} idx={idx} progress={progress} id={m} onOpen={openItem} stateOf={st} />)}</div>
          </div>
        )}
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>What it is</h3>
        <p>{c.summary}</p>
        <h3 className={s.h3}>Why it matters</h3>
        <p>{c.why}</p>
        <h3 className={s.h3}>You will be able to</h3>
        <ul className={s.list}>{c.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        {c.levels && (
          <p className={s.muted}>
            Built up over time: {Object.entries(c.levels).map(([ph, lv]) => `L${lv} by the end of phase ${ph}`).join(', ')}, L{c.target} at the end.
          </p>
        )}
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>Learn</h3>
        {path && (
          <div className={s.pathBox}>
            <p className={s.pathTitle}>{path.title}</p>
            <div className={s.pathOptions} role="radiogroup" aria-label={path.title}>
              {path.options.map((o) => (
                <label key={o.id} className={s.pathOption}>
                  <input type="radio" name={`path-${path.id}`} checked={progress.prefs.dls === o.id} onChange={() => update((d) => { d.prefs.dls = o.id; })} />
                  <span>
                    <strong>{o.name}</strong>
                    <span className={s.muted}>{o.covers}</span>
                  </span>
                </label>
              ))}
            </div>
            {(() => {
              const o = path.options.find((x) => x.id === progress.prefs.dls) || path.options[0];
              return (
                <div className={s.pathMore}>
                  {o.gives && <p>{o.gives}</p>}
                  {o.extra && <><p><strong>What the full path adds:</strong></p><ul className={s.list}>{o.extra.map((x) => <li key={x}>{x}</li>)}</ul></>}
                  {o.worthIt && <p>{o.worthIt}</p>}
                  <p className={s.muted}>{o.certificate}</p>
                </div>
              );
            })()}
          </div>
        )}
        {byTier.map(({ t, items }) => (
          <div key={t} className={s.tierGroup}>
            <p className={`${s.tierName} ${s[`tier_${t}`]}`}>{TIER_NAME[t]}</p>
            <ul className={s.resList}>
              {items.map((l) => {
                const r = idx.resById.get(l.res);
                const alt = l.free && idx.resById.get(l.free);
                const done = Boolean(progress.resources[r.id]);
                return (
                  <li key={l.res} className={s.resItem}>
                    <label className={s.check}>
                      <input type="checkbox" checked={done} onChange={() => update((d) => { if (done) delete d.resources[r.id]; else d.resources[r.id] = true; })} />
                      <span className="visually-hidden">Mark {r.title} completed</span>
                    </label>
                    <div className={s.resBody}>
                      <p className={s.resUseTitle}>{l.use}</p>
                      <p className={s.resFrom}>
                        <span className={s.resFromLabel}>From</span>{' '}
                        <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title} <ExternalIcon className={s.ext} /></a>
                      </p>
                      <p className={s.resMeta}>
                        <CostBadge r={r} /> <span>{r.provider}</span>{r.duration && <span> · {r.duration} in full</span>}
                      </p>
                      {alt && <p className={s.resUse}>Free alternative: <button type="button" className="link-quiet" onClick={() => openItem('r', alt.id)}>{alt.title}</button></p>}
                      <button type="button" className={`link-quiet ${s.resMore}`} onClick={() => openItem('r', r.id)}>Resource details</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>Practical exercise</h3>
        <p>{c.exercise}</p>
        <h3 className={s.h3}>Completion criteria <span className={s.count}>{crit.done} / {crit.total}</span></h3>
        <ul className={s.checklist}>
          {c.criteria.map((t) => (
            <li key={t}>
              <label className={s.checkRow}>
                <input type="checkbox" checked={Boolean(entry.criteria?.[textKey(t)])} onChange={() => toggleCriterion(t)} />
                <span>{t}</span>
              </label>
            </li>
          ))}
        </ul>
        <h3 className={s.h3}>Evidence</h3>
        <p className={s.muted}>{c.evidence}</p>
        <label className={s.field}>
          <span>Link or note to your evidence</span>
          <input type="text" value={entry.evidence || ''} onChange={(e) => edit((x) => { x.evidence = e.target.value; })} placeholder="Repository, document or write-up" />
        </label>
        {rank(status) >= rank('demonstrated') && (
          <label className={s.field}>
            <span>Reviewed by (for Independently validated)</span>
            <input type="text" value={entry.validatedBy || ''} onChange={(e) => edit((x) => { x.validatedBy = e.target.value; })} placeholder="Who reviewed it, and when" />
          </label>
        )}
        <label className={s.field}>
          <span>Notes</span>
          <textarea rows={3} value={entry.notes || ''} onChange={(e) => edit((x) => { x.notes = e.target.value; })} />
        </label>
      </section>

      <section className={s.block}>
        {c.prereqs.length > 0 && (<><h3 className={s.h3}>Required first</h3><div className={s.chips}>{c.prereqs.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
        {c.recommended.length > 0 && (<><h3 className={s.h3}>Helps to know first</h3><div className={s.chips}>{c.recommended.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
        {dependents.length > 0 && (<><h3 className={s.h3}>Unlocks</h3><div className={s.chips}>{dependents.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
        {c.related?.length > 0 && (<><h3 className={s.h3}>Related</h3><div className={s.chips}>{c.related.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
        {projects.length > 0 && (<><h3 className={s.h3}>Applied in</h3><div className={s.chips}>{projects.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} />)}</div></>)}
      </section>
    </article>
  );
}
