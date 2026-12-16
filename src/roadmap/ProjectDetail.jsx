import { useEffect, useState } from 'react';
import { effectivelyDemonstrated, isHeld, minutesOn, missingPrereqs, nextProject, projectAfterEdit, projectLockReason, projectState, projectStatusOf, projectViews, reportBoxOffered, satisfied, stateOf, textKey } from './logic';
import { projectLists } from './tabModel';
import { evidenceData } from './data';
import { projectWhy } from './evidenceModel';
import { PrereqWhy } from './EvidencePanel';
import { parseReportHeader, reportStatement } from './simulatorReport';
import { showToast, update } from './store';
import { pillarName, STATE_NAME } from './ui';
import { Checkbox } from './controls';
import SessionLog, { fmtMinutes } from './SessionLog';
import { Glyph } from './canvas/nodes';
import v from './Views.module.css';
import d from './ProjectDetail.module.css';

// The header and status card say the computed state (the same one the Projects views show), never the stored status alone.
const STATE_TEXT = { counts: 'Counts', held: "Doesn't count yet", locked: 'Locked', active: 'In progress', ready: 'Ready to start' };
const PROJECT_GLYPH = { counts: 'done', held: 'held', locked: 'locked', active: 'active', ready: 'available' };
const isUrl = (x) => /^https?:\/\/\S+\.\S+/.test((x || '').trim());

// One requirement as a row: its live state, id and title, opening it on click. `done` says whether it is done
// for this list's purpose (met, prepared or demonstrated); only then is it marked green.
const SHORT_STATE = { locked: 'Locked', available: 'Ready to start', active: 'In progress', held: 'Waiting on prerequisites', done: 'Demonstrated' };
function ReqRow({ idx, progress, id, openItem, done, doneText }) {
  const c = idx.byId.get(id);
  const pr = idx.projById.get(id);
  const st = c ? stateOf(idx, progress, id) : PROJECT_GLYPH[projectState(idx, progress, id)];
  const label = done ? doneText : c ? SHORT_STATE[st] : STATE_TEXT[projectState(idx, progress, id)];
  return (
    <li>
      <button type="button" className={d.row} onClick={() => openItem(c ? 'c' : 'p', id)} aria-label={`${id} ${c ? c.title : pr?.name}. ${c ? STATE_NAME[st] : label}.`}>
        <Glyph state={st} size={15} />
        <span className={d.rowId}>{id}</span>
        <span className={d.rowText}>
          <span className={d.rowTitle}>{c ? c.title : pr?.name}</span>
          <span className={`${d.rowState} ${done ? d.rowMet : ''}`}>{label}</span>
        </span>
      </button>
    </li>
  );
}

export default function ProjectDetail({ ctx, id, back, expanded = false }) {
  const { idx, progress, openItem } = ctx;
  const p = idx.projById.get(id);
  const entry = progress.projects[id] || {};
  const status = projectStatusOf(progress, id);
  const missing = missingPrereqs(idx, progress, id);
  const delivered = p.deliverables.filter((x) => entry.deliverables?.[textKey(x)]).length;
  const allDelivered = delivered === p.deliverables.length;
  const hasLink = Boolean(entry.link?.trim());
  const steps = [missing.length === 0, delivered > 0, allDelivered, hasLink, ['delivered', 'validated'].includes(status)];
  // Deliverables, delivery and review are closed while the project is locked; planning and the link stay open.
  // A mini-project says whether it can be started (a simulation without its kit cannot): the same view model the
  // Projects views use. Its reason closes the deliverables exactly as a prerequisite lock does.
  const isMini = p.kind === 'mini';
  const view = isMini ? projectViews(idx, progress).find((x) => x.id === id) : null;
  const notReady = view?.startable === false;
  const lockMsg = notReady ? view.startableReason : projectLockReason(idx, progress, id);
  const locked = Boolean(lockMsg);
  const held = isHeld(idx, progress, id);
  const state = projectState(idx, progress, id);
  const isNext = nextProject(idx, progress)?.id === id;
  const stateText = notReady ? 'Not ready' : state === 'counts' ? (status === 'validated' ? 'Counts · validated' : 'Counts · delivered') : STATE_TEXT[state];
  const logged = minutesOn(progress, id);
  const reqMet = p.prereqs.filter((x) => satisfied(idx, progress, x)).length;
  const prepDone = p.recommended.filter((x) => satisfied(idx, progress, x)).length;
  const shown = p.competencies.filter((x) => idx.byId.has(x) && effectivelyDemonstrated(idx, progress, x)).length;
  const phase = idx.phases.find((ph) => ph.id === p.phase);
  const lists = projectLists(idx, p);
  const unlocks = lists.unlocks.map((x) => idx.projById.get(x));
  const hasBrief = Boolean(p.outcomes?.length || p.scope); // a mini-project has no outcomes or scope: its summary sits in Details
  const stepNames = ['Prerequisites', 'Started', 'Deliverables', 'Link', 'Delivered'];
  const current = steps.findIndex((x) => !x); // the first step not done yet
  const linkHost = (() => { try { return new URL(entry.link.trim()).host; } catch { return entry.link?.trim(); } })();

  // Every project write goes through projectAfterEdit (logic.js): while locked, no new tick, delivery or review;
  // a link edit never changes the status; unticking a deliverable on a delivered project moves it back,
  // says so and offers Undo. The store's write boundary checks every write again.
  const edit = (fn, opts = {}) => {
    const o = { ...opts };
    update((dd) => {
      if (id === '__proto__' || id === 'constructor' || id === 'prototype') return;
      dd.projects[id] = { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...dd.projects[id] };
      const x = dd.projects[id];
      const before = { status: x.status, deliverables: { ...x.deliverables } };
      fn(x);
      if (projectAfterEdit(idx, progress, id, before, x).downgraded) {
        Object.assign(o, { toast: `Moved back from ${before.status === 'validated' ? 'Validated' : 'Delivered'} because a deliverable was unticked.`, undo: true });
      }
    }, o);
  };
  const guard = (adding, fn) => { if (adding && locked) { showToast(lockMsg); return; } fn(); };

  // Five short tabs, so each fits with little or no scrolling: the work, the brief, how it is judged, what it needs
  // and proves, and the time logged. In full screen each tab's sections flow into columns.
  const tabs = [
    { id: 'work', label: 'Details', count: `${delivered}/${p.deliverables.length}` },
    ...(hasBrief ? [{ id: 'brief', label: 'Brief' }] : []),
    { id: 'judging', label: 'Judging' },
    { id: 'reqs', label: 'Prerequisites', count: `${reqMet}/${p.prereqs.length}` },
    { id: 'sessions', label: 'Sessions', count: logged ? (logged >= 60 ? `${Math.round(logged / 60)} h` : `${logged} min`) : '' },
  ];
  const defaultTab = 'work';
  const [closed, setClosed] = useState({}); // requirement groups folded away
  const [tab, setTab] = useState(defaultTab);
  const [paste, setPaste] = useState(''); // the simulator report header being pasted
  const [pasteError, setPasteError] = useState('');
  useEffect(() => { setTab(defaultTab); setPaste(''); setPasteError(''); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const onTabKey = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    setTab(tabs[n].id);
    document.getElementById(`ptab-${tabs[n].id}`)?.focus();
  };
  // done(x): whether x is done for this list's purpose; doneText says so.
  const reqList = (ids, done = (x) => satisfied(idx, progress, x), doneText = 'Met') => <ul className={d.rows}>{ids.map((x) => <ReqRow key={x} idx={idx} progress={progress} id={x} openItem={openItem} done={done(x)} doneText={doneText} />)}</ul>;
  const demonstrated = (x) => idx.byId.has(x) && effectivelyDemonstrated(idx, progress, x);

  // Where the project stands, and the one thing to do about it.
  const statusCard = (
    <section className={`${d.status} ${d[`s_${notReady ? 'locked' : state}`]}`} aria-label="Status">
      <Glyph state={notReady ? 'locked' : PROJECT_GLYPH[state]} size={18} />
      <div className={d.statusBody}>
        {notReady && <><p className={d.statusTitle}>Not ready</p><p>{view.startableReason}</p></>}
        {!notReady && state === 'held' && <><p className={d.statusTitle}>Delivered, but it doesn't count yet</p><p>It counts once {missing.length === 1 ? 'this is' : 'these are'} done:</p>{reqList(missing)}</>}
        {!notReady && state === 'locked' && <><p className={d.statusTitle}>Locked until {missing.length === 1 ? 'this is' : 'these are'} done</p>{reqList(missing)}</>}
        {!notReady && state === 'ready' && <p className={d.statusTitle}>Ready to start</p>}
        {!notReady && state === 'active' && <><p className={d.statusTitle}>In progress · {delivered} of {p.deliverables.length} deliverables done</p><p>{allDelivered ? (hasLink ? 'Everything is ticked: mark it delivered.' : 'Everything is ticked: add a link to your work, then mark it delivered.') : `${p.deliverables.length - delivered} to go${hasLink ? '' : ', and a link to your work'}.`}</p></>}
        {!notReady && state === 'counts' && <p className={d.statusTitle}>{status === 'validated' ? 'Delivered and independently validated' : 'Delivered, and it counts'}</p>}
      </div>
    </section>
  );

  const deliverablesSec = (
      <section className={d.section} aria-labelledby="pd-deliv">
        <h3 id="pd-deliv" className={d.h}>Deliverables <span className={d.count}>{delivered} / {p.deliverables.length}</span></h3>
        <span className={d.bar} aria-hidden="true"><span style={{ width: `${p.deliverables.length ? (delivered / p.deliverables.length) * 100 : 0}%` }} /></span>
        <ul className={d.checks}>
          {p.deliverables.map((x) => (
            <li key={x}>
              <Checkbox checked={Boolean(entry.deliverables?.[textKey(x)])} disabled={locked && !entry.deliverables?.[textKey(x)]} title={locked && !entry.deliverables?.[textKey(x)] ? lockMsg : undefined} onChange={(val) => guard(val, () => edit((e) => { const k = textKey(x); if (e.deliverables[k]) delete e.deliverables[k]; else e.deliverables[k] = true; }))}>{x}</Checkbox>
            </li>
          ))}
        </ul>
      </section>
  );
  const evidenceSec = (
      <section className={d.section} aria-labelledby="pd-evid">
        <h3 id="pd-evid" className={d.h}>Evidence and delivery</h3>
        <label className={d.field}>
          <span>Link to your work (repository or document)</span>
          <span className={d.linkRow}>
            <input type="text" value={entry.link || ''} onChange={(e) => edit((x) => { x.link = e.target.value; })} placeholder="https://" />
            {isUrl(entry.link) && <a className={d.openLink} href={entry.link.trim()} target="_blank" rel="noopener noreferrer">Open ↗</a>}
          </span>
        </label>
        {!hasLink && <p className={d.hint}>Delivery needs a link that shows the work.</p>}
        <div className={d.deliverRow}>
          <button type="button" className={v.btnPrimary} disabled={locked || !allDelivered || !hasLink || ['delivered', 'validated'].includes(status)}
            onClick={() => guard(true, () => edit((x) => { x.status = 'delivered'; }, { toast: `Delivered: ${p.name}.`, undo: true }))}>
            {['delivered', 'validated'].includes(status) ? 'Delivered' : 'Mark as delivered'}
          </button>
          <span className={d.hint}>{locked && !['delivered', 'validated'].includes(status) ? lockMsg : ['delivered', 'validated'].includes(status) ? (held ? 'Delivered on record; it counts once its prerequisites are done.' : 'Delivered.') : (!allDelivered || !hasLink) ? 'Needs every deliverable ticked and a link to the work.' : 'Ready to mark as delivered.'}</span>
        </div>
        {['delivered', 'validated'].includes(status) && (
          <label className={d.field}>
            <span>Reviewed by (for independently validated)</span>
            <input type="text" value={entry.validatedBy || ''} disabled={locked} title={locked ? lockMsg : undefined} onChange={(e) => !locked && update((dd) => { if (id === '__proto__' || id === 'constructor' || id === 'prototype') return; dd.projects[id].validatedBy = e.target.value; dd.projects[id].status = e.target.value.trim() ? 'validated' : 'delivered'; })} />
          </label>
        )}
      </section>
  );

  // A simulation mini-project (M3) says what its evidence is and is not, word for word as the content file has it.
  const evidenceLabelSec = p.evidenceLabel ? (
    <section className={d.section} aria-labelledby="pd-evlabel">
      <h3 id="pd-evlabel" className={d.h}>What this evidence shows</h3>
      <p>{p.evidenceLabel}</p>
    </section>
  ) : null;

  // The simulator report header: offered only once the kit is ready. The site checks the shape of the pasted block and
  // says only what the paste states (simulatorReport.js).
  const run = entry.evidenceRun;
  const saveReport = () => {
    const r = parseReportHeader(paste);
    if (!r.ok) { setPasteError(r.reason); return; }
    setPasteError('');
    setPaste('');
    edit((x) => { x.evidenceRun = r.run; }, { toast: 'Saved the simulator report header.' });
  };
  const reportSec = reportBoxOffered(p) ? (
    <section className={d.section} aria-labelledby="pd-report">
      <h3 id="pd-report" className={d.h}>Simulator report</h3>
      {run && <p className={d.reportLine} role="status">{reportStatement(run)}</p>}
      <label className={d.field}>
        <span>{run ? 'Replace it: paste the header block of another report' : "Paste the header block of the simulator's report"}</span>
        <textarea rows={5} value={paste} spellCheck={false} onChange={(e) => { setPaste(e.target.value); setPasteError(''); }} placeholder={'opskit-report/1\nrun: …\nkit: …\nvariant: …\nreport_sha256: …'} aria-describedby={pasteError ? 'pd-report-err' : undefined} aria-invalid={pasteError ? true : undefined} />
      </label>
      {pasteError && <p id="pd-report-err" className={d.reportError} role="alert">{pasteError}</p>}
      <div className={d.deliverRow}>
        <button type="button" className={v.btnPrimary} disabled={!paste.trim()} onClick={saveReport}>Save report header</button>
        {run && <button type="button" className={d.linkBtn} onClick={() => edit((x) => { delete x.evidenceRun; }, { toast: 'Removed the simulator report header.', undo: true })}>Remove it</button>}
      </div>
    </section>
  ) : null;

  // Key fields, as at the top of a work item: where it stands at a glance.
  const fields = (
    <dl className={d.fields}>
      <div><dt>State</dt><dd><span className={`${d.pill} ${d[`pl_${state}`]}`}><Glyph state={PROJECT_GLYPH[state]} size={13} /> {stateText}</span>{isNext && <span className={d.pillNext}>Next</span>}</dd></div>
      <div><dt>Effort</dt><dd>About {p.hours} h</dd></div>
      <div><dt>Deliverables</dt><dd className={d.ddBar}>{delivered} of {p.deliverables.length}<span className={d.miniBar} aria-hidden="true"><span style={{ width: `${p.deliverables.length ? (delivered / p.deliverables.length) * 100 : 0}%` }} /></span></dd></div>
      <div><dt>Prerequisites</dt><dd>{reqMet} of {p.prereqs.length} met</dd></div>
      <div><dt>Evidence</dt><dd>{hasLink ? (isUrl(entry.link) ? <a href={entry.link.trim()} target="_blank" rel="noopener noreferrer">{linkHost} ↗</a> : linkHost) : <span className={d.muted}>Not added yet</span>}</dd></div>
    </dl>
  );

  // The project's path as a state graph: done steps, the current one, and what is left.
  const graph = (
    <ol className={d.graph} aria-label="Project steps">
      {stepNames.map((n, i) => (
        <li key={n} className={steps[i] ? d.gDone : i === current ? d.gNow : ''} title={`${n}: ${steps[i] ? 'done' : i === current ? 'current step' : 'to do'}`}>
          <span className={d.gDot} aria-hidden="true" />
          {n}<span className="visually-hidden">{steps[i] ? ': done' : i === current ? ': current step' : ': to do'}</span>
        </li>
      ))}
    </ol>
  );

  // Related work: what it needs, what it unlocks, and where it is evidence.
  const related = (
    <section className={d.section} aria-labelledby="pd-rel">
      <h3 id="pd-rel" className={d.h}>Related work</h3>
      <p className={d.subH}>Needs <span className={d.count}>{reqMet} / {p.prereqs.length} met</span></p>
      {reqList(lists.required)}
      <PrereqWhy rows={projectWhy(evidenceData, idx, p).required} title="Why required?" kind="required" titleOf={(x) => idx.byId.get(x)?.title || idx.projById.get(x)?.name || x} />
      {unlocks.length > 0 && (<>
        <p className={d.subH}>Unlocks</p>
        {reqList(unlocks.map((x) => x.id), (x) => satisfied(idx, progress, x), 'Counts')}
      </>)}
      <p className={d.subH}>Evidence for <span className={d.count}>{p.competencies.length} competencies</span></p>
      <button type="button" className={d.linkBtn} onClick={() => setTab('judging')}>See what it demonstrates</button>
    </section>
  );

  // Sections a project lacks are left out, not shown empty: a mini-project has a summary but no outcomes or scope.
  const aboutSec = (
    <section className={d.section} aria-labelledby="pd-about">
      <h3 id="pd-about" className={d.h}>About this project</h3>
      <p className={d.lead}>{p.summary}</p>
    </section>
  );
  const brief = (
    <>
      {aboutSec}
      {p.outcomes?.length > 0 && (
        <section className={d.section} aria-labelledby="pd-learn">
          <h3 id="pd-learn" className={d.h}>What you will learn</h3>
          <ul className={d.bullets}>{p.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>
      )}
      {p.scope && (
        <section className={d.section} aria-labelledby="pd-scope">
          <h3 id="pd-scope" className={d.h}>Scope</h3>
          <p>{p.scope}</p>
        </section>
      )}
    </>
  );

  const judging = (
    <>
      <section className={d.section} aria-labelledby="pd-judge">
        <h3 id="pd-judge" className={d.h}>How it is judged</h3>
        <ul className={d.criteria}>{p.criteria.map((o) => <li key={o}>{o}</li>)}</ul>
      </section>
      {p.independence && (
        <section className={d.section} aria-labelledby="pd-ai">
          <h3 id="pd-ai" className={d.h}>How to use AI here</h3>
          <p>{p.independence}</p>
        </section>
      )}
      {p.portfolio?.length > 0 && (
        <section className={d.section} aria-labelledby="pd-port">
          <h3 id="pd-port" className={d.h}>Portfolio artefacts</h3>
          <ul className={d.bullets}>{p.portfolio.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>
      )}
    </>
  );

  // Prerequisites (and, on Judging, what it demonstrates) as grouped tables, like a work item's links.
  const groups = [
    { key: 'req', title: 'Required first', ids: lists.required, done: (x) => satisfied(idx, progress, x), doneText: 'Met', count: `${reqMet} / ${p.prereqs.length} met` },
    { key: 'prep', title: 'Helpful preparation', ids: lists.preparation, done: (x) => satisfied(idx, progress, x), doneText: 'Done', count: `${prepDone} / ${p.recommended.length} done` },
  ].filter((g) => g.ids.length);
  const demoGroups = [
    { key: 'demo', title: 'Demonstrates', ids: lists.demonstrates, done: demonstrated, doneText: 'Demonstrated', count: `${shown} / ${p.competencies.length} demonstrated` },
  ].filter((g) => g.ids.length);
  const table = (gs, label, extra = '') => (
    <section className={`${d.section} ${d.tableCard} ${extra}`} aria-label={label}>
      <table className={d.table}>
        <thead><tr><th scope="col">Item</th><th scope="col">State</th><th scope="col" className={d.colWide}>Phase</th><th scope="col" className={d.colWide}>Pillar</th></tr></thead>
        {gs.map((g) => (
          <tbody key={g.key}>
            <tr className={d.groupRow}><th colSpan={4} scope="rowgroup">
              <button type="button" className={d.groupToggle} aria-expanded={!closed[g.key]} onClick={() => setClosed((c) => ({ ...c, [g.key]: !c[g.key] }))}>
                <span className={`${d.chev} ${closed[g.key] ? d.chevClosed : ''}`} aria-hidden="true" /><span className={d.groupTitle}>{g.title}</span><span className={d.count}>{g.count}</span>
              </button>
            </th></tr>
            {!closed[g.key] && g.ids.map((x) => {
              const c = idx.byId.get(x);
              const pr = idx.projById.get(x);
              const st = c ? stateOf(idx, progress, x) : PROJECT_GLYPH[projectState(idx, progress, x)];
              const done = g.done(x);
              return (
                <tr key={x}>
                  <td><button type="button" className={d.cellLink} onClick={() => openItem(c ? 'c' : 'p', x)}><Glyph state={st} size={14} /><span className={d.rowId}>{x}</span><span>{c ? c.title : pr?.name}</span></button></td>
                  <td className={done ? d.rowMet : d.rowState}>{done ? g.doneText : c ? SHORT_STATE[st] : STATE_TEXT[projectState(idx, progress, x)]}</td>
                  <td className={d.colWide}>{(c || pr)?.phase}</td>
                  <td className={d.colWide}>{c ? pillarName(idx, c.pillar) : 'Project'}</td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </section>
  );
  const reqs = table(groups, 'Prerequisites');

  const sessions = (
    <section className={d.section} aria-labelledby="pd-sess">
      <h3 id="pd-sess" className={d.h}>Sessions <span className={d.count}>{logged ? `${fmtMinutes(logged)} logged` : 'none yet'}</span></h3>
      <SessionLog progress={progress} refId={id} />
    </section>
  );

  return (
    <article className={`${d.root} ${expanded ? d.full : ''}`}>
      <header className={d.head}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <div className={d.titleRow}>
          <span className={`${d.badge} ${d[`b_${state}`]} ${isNext ? d.badgeNext : ''}`} aria-hidden="true">{p.id}</span>
          <div className={d.titleText}>
            <p className={d.crumb}>{isMini ? 'Mini-project' : 'Project'} · Phase {p.phase} · {phase?.name}</p>
            <h2 id="detail-title" className={d.title}>{p.name}</h2>
          </div>
          {isMini && <span className={d.kindPill}>Mini-project</span>}
        </div>
        <div className={d.metaRow}>
          <div className={d.metaLeft}>
            {expanded ? fields : (
              <p className={d.pills}>
                <span className={`${d.pill} ${d[`pl_${state}`]}`}><Glyph state={PROJECT_GLYPH[state]} size={13} /> {stateText}</span>
                {isNext && <span className={d.pillNext}>Your next project</span>}
              </p>
            )}
          </div>
          <div className={d.tabs} role="tablist" aria-label="Project sections">
            {tabs.map((t, i) => (
              <button key={t.id} id={`ptab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="ptab-panel" tabIndex={tab === t.id ? 0 : -1}
                className={d.tab} onClick={() => setTab(t.id)} onKeyDown={(e) => onTabKey(e, i)}>
                {t.label}{t.count && <span className={d.tabCount}>{t.count}</span>}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className={`${d.body} ${expanded && (tab === 'brief' || tab === 'judging') ? d.flow : ''}`} role="tabpanel" id="ptab-panel" aria-labelledby={`ptab-${tab}`}>
        {tab === 'work' && (expanded ? (
          <div className={d.detailsGrid}>
            <div className={d.gridFull}>{graph}</div>
            <div className={d.gridCol}>{statusCard}{evidenceLabelSec}{deliverablesSec}</div>
            <div className={d.gridCol}>{evidenceSec}{reportSec}<section className={d.section} aria-labelledby="pd-about2"><h3 id="pd-about2" className={d.h}>About this project</h3><p className={d.lead}>{p.summary}</p>{hasBrief && <button type="button" className={d.linkBtn} onClick={() => setTab('brief')}>Read the full brief</button>}</section></div>
            <div className={d.gridCol}>{related}</div>
          </div>
        ) : <>{fields}{graph}{statusCard}{evidenceLabelSec}{!hasBrief && aboutSec}{deliverablesSec}{evidenceSec}{reportSec}{related}</>)}
        {tab === 'brief' && brief}
        {tab === 'judging' && <>{judging}{table(demoGroups, 'Demonstrates', d.span)}</>}
        {tab === 'reqs' && reqs}
        {tab === 'sessions' && sessions}
      </div>
    </article>
  );
}
