import { resourceWhy } from './evidenceModel';
import { ResourceWhy } from './EvidencePanel';
import { ExternalIcon } from '../components/Icons';
import { update } from './store';
import { tickUnit } from './logic';
import { hasSections, legacyWholeTick, resourceProgress, unitDoneFor } from './model';
import { CostBadge, POSITION_NAME } from './ui';
import { describePlacement, orderedSections, resourcePlacements } from './tabModel';
import { Chips, FullCourse, TopicChip, TypeBadge } from './PanelKit';
import { Checkbox } from './controls';
import v from './Views.module.css';

export default function ResourceDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const r = idx.resById.get(id);
  const found = resourcePlacements(idx, id); // first encounter first, then every other placement, in the Map order
  const uses = found.placements;
  const alternatives = idx.altFor.get(id) || [];
  const sectioned = hasSections(r);
  const done = unitDoneFor(progress, id, r);
  const prog = resourceProgress(progress, r);
  const rows = [
    ['Provider', r.provider],
    ['Type', r.type],
    ['Duration', r.duration],
    ['Prerequisites', r.prereqs],
    ['Status', r.status && r.status !== 'current' ? r.status : null],
    ['Last verified', r.verified],
  ].filter(([, x]) => x);

  return (
    <article className={v.detail}>
      <header className={v.detailHead}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <p className={v.crumb}><TypeBadge type={r.type} /> <CostBadge r={r} /></p>
        <h2 id="detail-title" className={v.detailTitle}>{r.title}</h2>
        <div className={v.headActions}>
          <a className={v.btnPrimary} href={r.url} target="_blank" rel="noopener noreferrer">Open resource <ExternalIcon className={v.ext} /></a>
          {!sectioned && (
            <Checkbox checked={done} onChange={() => update((d) => { tickUnit(idx, d, id, !done); }, { toast: done ? 'Marked as not completed.' : 'Marked as completed.' })}>
              Completed (the parts the roadmap uses)
            </Checkbox>
          )}
        </div>
      </header>
      <div className={v.panel}>
        {sectioned && (
          <>
            <h3 className={v.h3}>Sections <span className={v.count}>{prog.done} of {prog.total} done</span></h3>
            {legacyWholeTick(progress, r) && <p className={v.muted} role="note">You ticked this whole resource before it was split into sections. That tick is kept, but it does not complete any section: tick the sections you have finished.</p>}
            <ul className={v.useList}>
              {orderedSections(idx, r).map((s) => {
                const unit = `${id}#${s.key}`; const on = unitDoneFor(progress, unit, r);
                const where = uses.filter((u) => u.section === s.key).map((u) => (u.position ? `${u.comp} (${POSITION_NAME[u.position]})` : u.comp)).join(', ');
                return (
                  <li key={s.key}>
                    <Checkbox checked={on} label={`Mark ${s.title} completed`} onChange={() => update((d) => { tickUnit(idx, d, unit, !on); }, { toast: on ? 'Marked as not completed.' : 'Marked as completed.' })}>{s.title}</Checkbox>
                    {where && <span className={v.muted}> · {where}</span>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <h3 className={v.h3}>Why it is here</h3>
        <ResourceWhy why={resourceWhy(r)} />
        {r.extras && (<><h3 className={v.h3}>Free, with paid extras</h3><p>{r.extras}</p></>)}
        {r.gaps && (<><h3 className={v.h3}>What it does not cover</h3><p>{r.gaps}</p></>)}
        {r.full && (<><h3 className={v.h3}>If you take the whole course</h3><FullCourse full={r.full} open /></>)}
        {r.note && <div className={v.lockNote} role="note"><p><strong>Note:</strong> {r.note}</p></div>}
        {(() => {
          const ts = (idx.resTopics.get(id) || []).map((x) => idx.topicById.get(x)).filter(Boolean);
          if (!ts.length) return null;
          const by = new Map();
          for (const t of ts) { if (!by.has(t.comp)) by.set(t.comp, []); by.get(t.comp).push(t); }
          return (
            <>
              <h3 className={v.h3}>What it teaches <span className={v.count}>{ts.length} topics, skills and tools</span></h3>
              {[...by.entries()].map(([comp, list]) => (
                <div key={comp} className={v.teachGroup}>
                  <p className={v.teachComp}><button type="button" className={v.linkBtn} onClick={() => openItem('c', comp)}>{comp} · {idx.byId.get(comp).title}</button></p>
                  <Chips>{list.map((t) => <TopicChip key={t.id} t={t} state={progress.topics?.[t.id]} onClick={() => openItem('t', t.id)} />)}</Chips>
                </div>
              ))}
            </>
          );
        })()}
        <h3 className={v.h3}>Used for</h3>
        {uses.length === 0 && <p className={v.muted}>{found.kind === 'topic' ? `Taught inside the topics of ${found.after}.` : found.kind === 'project' ? `A source for project ${found.after}.` : 'Not attached to a competency yet.'}</p>}
        <ul className={v.useList}>
          {uses.map((u, i) => {
            const t = describePlacement(idx, id, u);
            return (
              <li key={`${u.comp}-${u.section || ''}-${i}`}>
                <button type="button" className={v.idChipBtn} onClick={() => openItem('c', u.comp)}>{u.comp}</button>
                <span><strong>{idx.byId.get(u.comp).title}</strong> <span className={v.muted}>· {u.first ? 'First met here' : 'Used again'}{t.position ? `, ${t.position}` : ''}{t.section ? `, ${t.section}` : ''}{t.note ? `: ${t.note}` : ''}</span></span>
              </li>
            );
          })}
        </ul>
        {alternatives.length > 0 && (
          <>
            <h3 className={v.h3}>Also offered as a free alternative</h3>
            <ul className={v.useList}>
              {alternatives.map((a, i) => (
                <li key={`${a.comp}-${a.res}-${i}`}>
                  <button type="button" className={v.idChipBtn} onClick={() => openItem('c', a.comp)}>{a.comp}</button>
                  <span><strong>{idx.byId.get(a.comp).title}</strong> <span className={v.muted}>· Free alternative for <button type="button" className={v.linkBtn} onClick={() => openItem('r', a.res)}>{idx.resById.get(a.res)?.title || a.res}</button></span></span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className={v.h3}>Details</h3>
        <dl className={v.dl}>
          {rows.map(([k, x]) => (<div key={k}><dt>{k}</dt><dd>{x}</dd></div>))}
          <div><dt>Verified on</dt><dd><a href={r.source} target="_blank" rel="noopener noreferrer">{r.source}</a></dd></div>
        </dl>
      </div>
    </article>
  );
}
