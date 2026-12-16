import { update } from './store';
import { resourceDone } from './model';
import { elsewhereTopics, resourceUnits, topicResources, topicShowsVisual } from './tabModel';
import { pillarName } from './ui';
import { Chips, Lead, ResBox, ResRow, StatusSwitch, TopicChip, splitByCost, useDescription } from './PanelKit';
import v from './Views.module.css';
import pk from './Panel.module.css';

const TYPE = { concept: 'Concept', skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };
const STATUS = [
  { value: 'todo', label: 'To learn' },
  { value: 'learning', label: 'Learning', icon: '◔' },
  { value: 'done', label: 'Done', icon: '✓' },
  { value: 'skip', label: 'Skip' },
];
const toValue = (s) => (s === true ? 'done' : s === 'learning' || s === 'skip' ? s : 'todo');
const MSG = { todo: 'Set back to “to learn”.', learning: 'Marked as learning.', done: 'Marked as learned.', skip: 'Skipped.' };

// A single topic, skill, tool or standard from a competency's tree: what teaches it, where it sits.
export default function TopicDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const t = idx.topicById.get(id);
  const desc = useDescription(id);
  if (!t) return null;
  const c = idx.byId.get(t.comp);
  const trail = [];
  for (let p = t.parent; p; p = idx.topicById.get(p)?.parent) trail.unshift(idx.topicById.get(p));
  const kids = (t.kids || []).map((k) => idx.topicById.get(k.id)).filter(Boolean);
  const status = toValue(progress.topics?.[id]);
  const elsewhere = elsewhereTopics(idx, id); // the Map order of the competencies; the cap never cuts inside an unordered slot
  const res = topicResources(idx, t); // the resource sequence order; free, paid and visual stay grouped below
  const supporting = [...new Set(res.map((x) => x.id))].map((rid) => resourceUnits(idx, progress, idx.resById.get(rid))).reduce((n, u) => ({ done: n.done + u.done, total: n.total + u.total }), { done: 0, total: 0 }); // display only: never sets the topic status
  const isVisual = (x) => topicShowsVisual(idx, t, x.id); // the competency's own placement flag, not the resource-level flag (G-7B-VISUAL)
  const visual = res.filter(isVisual);
  const { free, paid } = splitByCost(res.filter((x) => !isVisual(x)), (x) => x.r);
  const inherited = !t.own ? `Taught as part of ${trail.length ? `“${trail[trail.length - 1].t}”` : 'the competency'}: the same sections cover it.` : null;
  const setStatus = (val) => update((d) => {
    d.topics = { ...(d.topics || {}) };
    if (val === 'todo') delete d.topics[id];
    else d.topics[id] = val === 'done' ? true : val;
  }, { toast: MSG[val] });
  const row = ({ r, s }) => <ResRow key={r.id + s} r={r} part={s} done={resourceDone(progress, r)} onDetails={() => openItem('r', r.id)} />;

  return (
    <article className={`${v.detail} ${v[`p_${c.pillar}`]}`}>
      <header className={v.detailHead}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <p className={v.crumb}>
          <span className={v.pillarDot} aria-hidden="true" />{pillarName(idx, c.pillar)} ·{' '}
          <button type="button" className={v.linkBtn} onClick={() => openItem('c', c.id)}>{c.title}</button>
          {trail.map((p) => <span key={p.id}> · <button type="button" className={v.linkBtn} onClick={() => openItem('t', p.id)}>{p.t}</button></span>)}
        </p>
        <h2 id="detail-title" className={v.detailTitle}>{t.t}</h2>
        <div className={v.headActions}>
          <span className={v.typeBadge}>{TYPE[t.type] || 'Topic'}</span>
          <StatusSwitch label="Your status for this topic" value={status} options={STATUS} onChange={setStatus} />
        </div>
      </header>
      <div className={v.panel}>
        {desc === null ? <div aria-hidden="true"><div className={pk.skeleton} /><div className={pk.skeleton} style={{ width: '70%' }} /></div> : <Lead>{desc}</Lead>}
        <h3 className={v.h3}>Where to learn it</h3>
        {res.length === 0 ? <p className={v.muted}>No resources currently mapped to this topic.</p> : (
          <>
            <p className={v.muted}>{supporting.done} of {supporting.total} supporting units done. Your status above is yours to set; ticking units never changes it.</p>
            {free.length > 0 && <ResBox title="Free resources" icon="♥" tone="free" note={inherited}>{free.map(row)}</ResBox>}
            {paid.length > 0 && <ResBox title="Paid and Pro resources" icon="★" tone="paid" note={free.length ? null : inherited}>{paid.map(row)}</ResBox>}
            {visual.length > 0 && <ResBox title="Visual · see it work and play with it" icon="◈" tone="visual" note={free.length || paid.length ? null : inherited}>{visual.map(row)}</ResBox>}
          </>
        )}
        {kids.length > 0 && (
          <>
            <h3 className={v.h3}>Inside this topic <span className={v.count}>{kids.length}</span></h3>
            <Chips>{kids.map((k) => <TopicChip key={k.id} t={k} state={progress.topics?.[k.id]} onClick={() => openItem('t', k.id)} />)}</Chips>
          </>
        )}
        <h3 className={v.h3}>Part of</h3>
        <p><button type="button" className={v.linkBtn} onClick={() => openItem('c', c.id)}>{c.id} · {c.title}</button> <span className={v.muted}>· Phase {c.phase}</span></p>
        {elsewhere.shown.length > 0 && (
          <>
            <h3 className={v.h3}>Also appears in</h3>
            <div className={v.chips}>
              {elsewhere.shown.map((x) => (
                <button key={x.id} type="button" className={v.topicChip} onClick={() => openItem('t', x.id)}>{idx.byId.get(x.comp).title}</button>
              ))}
              {elsewhere.more > 0 && <span className={v.muted}>+{elsewhere.more} more</span>}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
