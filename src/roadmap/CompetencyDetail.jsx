import { useEffect, useState } from 'react';
import { ExternalIcon } from '../components/Icons';
import { blockReason, challengesAfter, isHeld, learnNote, lockReason, missingPrereqs, nextAction, stateOf, statusAfterEdit, stepsOf, STEP_NAMES, textKey, minutesOn, rank, tickUnit } from './logic';
import { displayPosition, learnGroups, unitDoneFor, unitId } from './model';
import { showToast, update } from './store';
import { ChallengeChip, Chip, LEVEL_NAME, PRIORITY_NAME, pillarName } from './ui';
import { FullCourse, ResBox, ResRow } from './PanelKit';
import { Excerpt } from './Excerpt';
import pk from './Panel.module.css';
import { Checkbox } from './controls';
import { Glyph } from './canvas/nodes';
import SessionLog from './SessionLog';
import { rungsFor } from './ladder';
import { describePlacement, inOrder, layerLabel } from './tabModel';
import { prereqsInOrder } from './sequence';
import { evidenceData } from './data';
import { competencyWhy, layerWhy, phaseWhy } from './evidenceModel';
import { PhaseWhy, PrereqWhy } from './EvidencePanel';
import v from './Views.module.css';

const now = () => new Date().toISOString();
// Only Start here and Practise count for the Learn step; Deepen and Reference are shown and tickable but never block.
const POSITION_TITLE = { START: 'Start here · counts for the Learn step', PRACTISE: 'Practise · counts for the Learn step', DEEPEN: 'Deepen · optional', REFERENCE: 'Reference · docs to look things up in' };
const POSITION_LOOK = { START: ['free', '●'], PRACTISE: ['topics', '◐'], DEEPEN: ['paid', '○'], REFERENCE: ['ref', '▤'] };
const TABS = [
  { id: 'overview', name: 'Overview' },
  { id: 'learn', name: 'Learn' },
  { id: 'prove', name: 'Prove it' },
  { id: 'links', name: 'Connections' },
];
const lastTab = {};
const POSITION_TAG = { START: 'Start here', PRACTISE: 'Practise', DEEPEN: 'Deepen', REFERENCE: 'Reference' };

export function StepTracker({ steps, compact }) {
  return (
    <ol className={`${v.steps} ${compact ? v.stepsCompact : ''}`} aria-label={`${steps.count} of 5 steps done`}>
      {STEP_NAMES.map((n, i) => (
        <li key={n} className={steps.done[i] ? v.stepOn : ''}>
          <span className={v.stepDot} aria-hidden="true">{steps.done[i] ? '✓' : i + 1}</span>
          <span className={v.stepLabel}>{n}<span className="visually-hidden">{steps.done[i] ? ': done' : ': to do'}</span></span>
        </li>
      ))}
    </ol>
  );
}

const TYPE_TAG = { skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };
function TreeList({ list, progress, openItem, depth = 1 }) {
  return (
    <ul className={`${v.tree} ${depth > 1 ? v.treeSub : ''}`}>
      {list.map((n) => (
        <li key={n.id}>
          <button type="button" className={v.treeItem} onClick={() => openItem('t', n.id)}>
            {progress.topics?.[n.id] === true ? <span className={v.treeDone} aria-label="learned">✓</span> : <span className={v.treeDot} aria-hidden="true" />}
            <span>{n.t}</span>
            {TYPE_TAG[n.type] && <span className={v.chipType}>{TYPE_TAG[n.type]}</span>}
          </button>
          {n.kids?.length > 0 && <TreeList list={n.kids} progress={progress} openItem={openItem} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}

// `expanded` and `initialTab` exist for the tests: they render every long text open, on a chosen tab.
export default function CompetencyDetail({ ctx, id, back, expanded = false, initialTab }) {
  const { idx, progress, openItem, ladder, go } = ctx;
  const rungs = ladder ? rungsFor(ladder, idx.byId.get(id)) : [];
  const c = idx.byId.get(id);
  const entry = progress.comps[id] || {};
  const steps = stepsOf(idx, progress, id);
  const next = nextAction(idx, progress, id);
  const missing = missingPrereqs(idx, progress, id); // in the Map order: the one "Needs X first" list
  const stage = idx.seq.byId.get(id).stage;
  const st = (x) => stateOf(idx, progress, x);
  const path = idx.paths.find((p) => p.competencies.includes(id));
  const focused = progress.focus.includes(id);
  const logged = minutesOn(progress, id);
  const defaultTab = missing.length && !steps.count ? 'overview' : steps.done[0] ? 'prove' : 'learn';
  const [tab, setTab] = useState(initialTab || lastTab[id] || defaultTab);
  useEffect(() => { setTab(lastTab[id] || defaultTab); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (t) => { lastTab[id] = t; setTab(t); };
  // Completion steps (exercise, criteria, Demonstrated, review) are closed while locked; reading ahead,
  // resources, notes and evidence drafts stay open. The logic enforces the same rule (derivedStatus,
  // blockReason), so these guards are the visible half, not the only one.
  const lockMsg = lockReason(idx, progress, id);
  const locked = Boolean(lockMsg);
  const held = isHeld(idx, progress, id);
  const guard = (adding, fn) => { if (adding && locked) { showToast(lockMsg); return; } fn(); };

  // Every edit re-derives the status through statusAfterEdit (logic.js): it can rise as steps are ticked, and
  // moves back only when this edit removed a requirement (an untick, or clearing the evidence). Editing the
  // evidence text never changes a stored status. Moving back from Demonstrated says so and can be undone.
  const edit = (fn, opts = {}) => {
    const before = progress.comps[id]?.status || 'not-started';
    const o = { ...opts };
    update((d) => {
      if (id === '__proto__' || id === 'constructor' || id === 'prototype') return;
      const was = structuredClone(d);
      d.comps[id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false, ...d.comps[id] };
      fn(d.comps[id], d);
      d.comps[id].updated = now();
      d.comps[id].status = statusAfterEdit(idx, was, d, id);
      if (rank(before) >= rank('demonstrated') && rank(d.comps[id].status) < rank('demonstrated')) {
        Object.assign(o, { toast: 'Moved back from Demonstrated because a requirement is no longer met.', undo: true });
      }
    }, o);
  };

  const markDemonstrated = () => {
    const why = blockReason(idx, { ...progress, comps: { ...progress.comps, [id]: { ...entry, exercise: steps.done[1] } } }, id, 'demonstrated');
    if (why) { showToast(why); return; }
    const unlocks = (idx.dependents.get(id) || []).map((x) => idx.byId.get(x).title).slice(0, 3);
    update((d) => { if (id === '__proto__' || id === 'constructor' || id === 'prototype') return; d.comps[id] = { ...d.comps[id], status: 'demonstrated', updated: now() }; d.focus = d.focus.filter((x) => x !== id); },
      { toast: `Demonstrated: ${c.title}.${unlocks.length ? ` Unlocks ${unlocks.join(', ')}.` : ''}`, undo: true });
  };

  const groups = learnGroups(c);
  const dependents = idx.dependents.get(id) || [];
  const projects = idx.projectsOf.get(id) || [];
  const practise = challengesAfter(idx, id); // empty while the practice content is switched off
  const canDemonstrate = !locked && steps.done[1] && steps.done[2] && steps.done[3] && !steps.done[4];

  return (
    <article className={`${v.detail} ${v[`p_${c.pillar}`]}`}>
      <header className={v.detailHead}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <p className={v.crumb}><span className={v.pillarDot} aria-hidden="true" />{pillarName(idx, c.pillar)} · {c.group} · <span className={v.idChip}>{c.id}</span> · {stage.layer ? `Layer ${stage.layer}, ${layerLabel(idx, stage.layer)}` : layerLabel(idx, null)}{stage.parallelGroup ? ', runs alongside its layer-mates' : ''}</p>
        <h2 id="detail-title" className={v.detailTitle}><Glyph state={st(id)} size={20} /> {c.title}</h2>
        <StepTracker steps={steps} />
        <div className={v.headActions}>
          <button type="button" className={focused ? v.btnSoftOn : v.btnSoft} aria-pressed={focused} disabled={!focused && progress.focus.length >= 3}
            onClick={() => update((d) => { d.focus = focused ? d.focus.filter((x) => x !== id) : [...d.focus, id]; }, { toast: focused ? 'Removed from focus.' : 'Added to your focus.' })}>
            {focused ? '★ In focus' : progress.focus.length >= 3 ? 'Focus is full (3)' : '☆ Add to focus'}
          </button>
          <span className={v.headMeta}>{logged ? `${Math.round(logged / 6) / 10} of about ${c.hours} h logged` : `About ${c.hours} h`}</span>
        </div>
      </header>

      <div className={v.nextCard} data-step={next.step}>
        <p className={v.nextLabel}>Next step</p>
        <p className={v.nextText}>{next.text}</p>
        {next.detail && <p className={v.nextDetail}>{next.detail}</p>}
        {next.step === 4 && <button type="button" className={v.btnPrimary} onClick={markDemonstrated}>Mark as Demonstrated</button>}
        {next.res && <a className={v.btnGhost} href={idx.resById.get(next.res).url} target="_blank" rel="noopener noreferrer">Open resource <ExternalIcon className={v.ext} /></a>}
      </div>

      {missing.length > 0 && (
        <div className={`${v.lockNote} ${held ? v.heldNote : ''}`} role="note">
          {held
            ? <p><strong>Done — waiting on prerequisites.</strong> You completed this before {missing.length === 1 ? 'its prerequisite was' : 'its prerequisites were'} done. Your work is kept as it is; it counts again, by itself, once {missing.length === 1 ? 'this is' : 'these are'} done with {missing.length === 1 ? 'its' : 'their'} own prerequisites:</p>
            : <p><strong>Needs {missing.join(', ')} first.</strong> {missing.length === 1 ? 'Its' : 'Their'} own prerequisites come first too. You can still read ahead, tick resources and draft your evidence; the exercise, criteria and Demonstrated open once it unlocks.</p>}
          <div className={v.chips}>{missing.map((m) => <Chip key={m} idx={idx} progress={progress} id={m} onOpen={openItem} stateOf={st} />)}</div>
        </div>
      )}

      <div className={v.tabBar}>
      <p className={v.tabBarTitle} aria-hidden="true">{c.title}</p>
      <div className={v.tabs} role="tablist" aria-label="Competency sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1}
            className={v.tab} onClick={() => pick(t.id)}
            onKeyDown={(e) => {
              const i = TABS.findIndex((x) => x.id === tab);
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                const n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].id;
                pick(n);
                document.getElementById(`tab-${n}`)?.focus();
              }
            }}>
            {t.name}{t.id === 'learn' ? ` ${steps.learnDone}/${steps.learnTotal}` : t.id === 'prove' ? ` ${steps.crit.done}/${steps.crit.total}` : ''}
          </button>
        ))}
      </div>
      </div>

      <div className={v.panel} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'overview' && (
          <>
            {c.forYou && <div className={v.calloutYou}><p className={v.calloutLabel}>For you</p><p>{c.forYou}</p></div>}
            {c.industry && <div className={v.calloutIndustry}><p className={v.calloutLabel}>Industry bar</p><p>{c.industry}</p></div>}
            <PhaseWhy phase={phaseWhy(evidenceData, c.phase)} layer={layerWhy(evidenceData, c.layer)} go={go} />
            <dl className={v.facts}>
              <div><dt>Target</dt><dd>L{c.target} {LEVEL_NAME[c.target]}</dd></div>
              <div><dt>Priority</dt><dd>{PRIORITY_NAME[c.priority]}</dd></div>
              <div><dt>Phase</dt><dd>{c.phase}. {idx.phases.find((p) => p.id === c.phase)?.name}</dd></div>
              <div><dt>Estimate</dt><dd>About {c.hours} h</dd></div>
            </dl>
            {rungs.length > 0 && (
              <div className={v.rungLine}>
                <p className={v.calloutLabel}>Career ladder</p>
                <p className={v.muted}>Needed from {rungs[0].r.title}{c.leadership ? ', a leadership competency added for the rungs above Senior' : ''}.</p>
                <div className={v.chips}>
                  {rungs.map(({ r, level }) => (
                    <button key={r.id} type="button" className={v.idChipBtn} title={`${r.title}: level ${level}, ${LEVEL_NAME[level]}`} onClick={() => go({ view: 'ladder', rung: r.id, open: null })}>{r.short} L{level}</button>
                  ))}
                </div>
              </div>
            )}
            <h3 className={v.h3}>What it is</h3>
            <p>{c.summary}</p>
            <h3 className={v.h3}>Why it matters</h3>
            <p>{c.why}</p>
            <h3 className={v.h3}>You will be able to</h3>
            <ul className={v.list}>{c.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
            {c.treeResolved?.length > 0 && (
              <>
                <h3 className={v.h3}>Topics, skills and tools</h3>
                <TreeList list={c.treeResolved} progress={progress} openItem={openItem} />
              </>
            )}
            {c.levels && <p className={v.muted}>Built up over time: {Object.entries(c.levels).map(([ph, lv]) => `L${lv} by the end of phase ${ph}`).join(', ')}, L{c.target} at the end.</p>}
          </>
        )}

        {tab === 'learn' && (
          <>
            {path && (
              <details className={v.pathBox}>
                <summary>{path.title}: {path.options.find((o) => o.id === progress.prefs.dls)?.name || path.options[0].name}</summary>
                <div className={v.pathOptions} role="radiogroup" aria-label={path.title}>
                  {path.options.map((o) => (
                    <label key={o.id} className={v.pathOption}>
                      <input type="radio" className={v.radioNative} name={`path-${path.id}`} checked={progress.prefs.dls === o.id} onChange={() => update((d) => { d.prefs.dls = o.id; })} />
                      <span className={v.radioDot} aria-hidden="true" />
                      <span><strong>{o.name}</strong><span className={v.muted}>{o.covers}</span></span>
                    </label>
                  ))}
                </div>
                {(() => {
                  const o = path.options.find((x) => x.id === progress.prefs.dls) || path.options[0];
                  return (
                    <div className={v.pathMore}>
                      {o.gives && <p>{o.gives}</p>}
                      {o.extra && <><p><strong>What the full path adds:</strong></p><ul className={v.list}>{o.extra.map((x) => <li key={x}>{x}</li>)}</ul></>}
                      {o.worthIt && <p>{o.worthIt}</p>}
                      <p className={v.muted}>{o.certificate}</p>
                    </div>
                  );
                })()}
              </details>
            )}
            {groups.map(({ position, items }) => (
              <ResBox key={position} tone={POSITION_LOOK[position][0]} icon={POSITION_LOOK[position][1]}
                title={POSITION_TITLE[position]}>
                {items.map((l, i) => {
                  const r = idx.resById.get(l.res);
                  const alt = l.free && idx.resById.get(l.free);
                  const unit = unitId(l);
                  const done = unitDoneFor(progress, unit, r);
                  const sec = l.section && r.sections?.find((x) => x.key === l.section);
                  const said = describePlacement(idx, l.res, { comp: id, section: l.section }); // the section and its note, each said once (as in Resource detail)
                  return (
                    <ResRow key={`${l.res}-${i}`} r={r} part={<>{POSITION_TAG[displayPosition(l)]}{said.section ? ` · ${said.section}` : ''}{l.visual && <span className={pk.visualBadge} data-visual-placement="">◈ Visual</span>}</>} done={done} onDetails={() => openItem('r', r.id)}
                      control={<Checkbox checked={done} label={`Mark ${r.title}${sec ? `, ${sec.title},` : ''} completed`} onChange={() => update((d) => { tickUnit(idx, d, unit, !done); })} />}
                      more={(
                        <>
                          {l.purpose && <p className={pk.purpose}>{l.purpose}</p>}
                          {said.note && <p className={pk.use}>{said.note}</p>}
                          <FullCourse full={r.full} />
                          {alt && <p className={pk.rowSub}>Free alternative: <button type="button" className={pk.rowMore} onClick={() => openItem('r', alt.id)}>{alt.title}</button></p>}
                        </>
                      )} />
                  );
                })}
              </ResBox>
            ))}
            {learnNote(steps) && <p className={v.muted} role="note">{learnNote(steps)}</p>}
            <Checkbox checked={Boolean(entry.learned)} onChange={(val) => edit((e) => { e.learned = val; })}>I learned this another way (counts as the Learn step)</Checkbox>
          </>
        )}

        {tab === 'prove' && (
          <>
            <h3 className={v.h3}>Practical exercise</h3>
            <Excerpt text={c.exercise} label="exercise" defaultOpen={expanded} />
            <div className={v.checkCard}>
              <Checkbox checked={steps.done[1]} disabled={locked && !steps.done[1]} title={locked && !steps.done[1] ? lockMsg : undefined} onChange={(val) => guard(val, () => edit((e) => { e.exercise = val; if (!val && rank(e.status) >= rank('exercise-done')) e.status = 'resources-done'; }))}>I have completed the exercise</Checkbox>
            </div>
            <h3 className={v.h3}>Completion criteria <span className={v.count}>{steps.crit.done} / {steps.crit.total}</span></h3>
            <details className={v.expander} open={expanded}>
            <summary>{c.criteria.length} criteria: tick each one when you meet it</summary>
            <ul className={v.checklist}>
              {c.criteria.map((t) => (
                <li key={t}><Checkbox checked={Boolean(entry.criteria?.[textKey(t)])} disabled={locked && !entry.criteria?.[textKey(t)]} title={locked && !entry.criteria?.[textKey(t)] ? lockMsg : undefined} onChange={(val) => guard(val, () => edit((e) => { const k = textKey(t); if (e.criteria[k]) delete e.criteria[k]; else e.criteria[k] = true; }))}>{t}</Checkbox></li>
              ))}
            </ul>
            </details>
            <h3 className={v.h3}>Evidence</h3>
            <p className={v.muted}>{c.evidence}</p>
            <label className={v.field}>
              <span>Links or notes that point to your evidence</span>
              <textarea rows={2} value={entry.evidence || ''} onChange={(e) => edit((x) => { x.evidence = e.target.value; })} placeholder="Repository, write-up or demo, one per line" />
            </label>
            <div className={v.demoRow}>
              <button type="button" className={v.btnPrimary} disabled={!canDemonstrate} onClick={markDemonstrated}>{steps.done[4] ? 'Demonstrated' : 'Mark as Demonstrated'}</button>
              {!canDemonstrate && !steps.done[4] && <span className={v.muted}>{locked ? lockMsg : 'Needs the exercise, every criterion and evidence. Finishing courses never counts on its own.'}</span>}
            </div>
            {steps.done[4] && (
              <label className={v.field}>
                <span>Reviewed by (for Independently validated)</span>
                <input type="text" value={entry.validatedBy || ''} disabled={locked} title={locked ? lockMsg : undefined} onChange={(e) => !locked && update((d) => { if (id === '__proto__' || id === 'constructor' || id === 'prototype') return; d.comps[id].validatedBy = e.target.value; if (e.target.value.trim()) d.comps[id].status = 'validated'; else if (d.comps[id].status === 'validated') d.comps[id].status = 'demonstrated'; })} placeholder="Who reviewed it, and when" />
              </label>
            )}
            <h3 className={v.h3}>Sessions</h3>
            <SessionLog progress={progress} refId={id} />
            <label className={v.field}>
              <span>Notes</span>
              <textarea rows={3} value={entry.notes || ''} onChange={(e) => update((d) => { if (id === '__proto__' || id === 'constructor' || id === 'prototype') return; d.comps[id] = { ...(d.comps[id] || { status: 'not-started', criteria: {} }), notes: e.target.value }; })} />
            </label>
          </>
        )}

        {tab === 'links' && (
          <>
            {c.prereqs.length > 0 && (<><h3 className={v.h3}>Required first</h3><div className={v.chips}>{prereqsInOrder(idx.seq, id).map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div><PrereqWhy rows={competencyWhy(evidenceData, idx, c).required} title="Why required?" kind="required" titleOf={(x) => idx.byId.get(x)?.title || x} /></>)}
            {c.recommended.length > 0 && (<><h3 className={v.h3}>Helps to know first</h3><div className={v.chips}>{inOrder(idx, c.recommended).map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div><PrereqWhy rows={competencyWhy(evidenceData, idx, c).recommended} title="Why recommended?" kind="recommended" titleOf={(x) => idx.byId.get(x)?.title || x} /></>)}
            {dependents.length > 0 && (<><h3 className={v.h3}>Unlocks</h3><div className={v.chips}>{dependents.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
            {c.related?.length > 0 && (<><h3 className={v.h3}>Related</h3><div className={v.chips}>{inOrder(idx, c.related).map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} stateOf={st} />)}</div></>)}
            {projects.length > 0 && (<><h3 className={v.h3}>Applied in projects</h3><div className={v.chips}>{projects.map((x) => <Chip key={x} idx={idx} progress={progress} id={x} onOpen={openItem} />)}</div></>)}
            {practise.length > 0 && (<><h3 className={v.h3}>Practise</h3><div className={v.chips}>{practise.map((x) => <ChallengeChip key={x.id} challenge={x} onOpen={openItem} />)}</div></>)}
          </>
        )}
      </div>
    </article>
  );
}
