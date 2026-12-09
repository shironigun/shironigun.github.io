import { ExternalIcon } from '../components/Icons';
import { update } from './store';
import { CostBadge, pillarName } from './ui';
import { Checkbox } from './controls';
import v from './Views.module.css';

const TYPE = { concept: 'Concept', skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };

// A single topic, skill, tool or standard from a competency's tree: what teaches it, where it sits.
export default function TopicDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const t = idx.topicById.get(id);
  if (!t) return null;
  const c = idx.byId.get(t.comp);
  const trail = [];
  for (let p = t.parent; p; p = idx.topicById.get(p)?.parent) trail.unshift(idx.topicById.get(p));
  const kids = (t.kids || []).map((k) => idx.topicById.get(k.id)).filter(Boolean);
  const done = Boolean(progress.topics?.[id]);
  const elsewhere = [...idx.topicById.values()].filter((x) => x.id !== id && x.t.toLowerCase() === t.t.toLowerCase());
  const res = (t.resolvedRes || []).map((r) => ({ ...r, r: idx.resById.get(r.id) })).filter((x) => x.r);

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
          <Checkbox checked={done} onChange={(on) => update((d) => { d.topics = { ...(d.topics || {}) }; if (on) d.topics[id] = true; else delete d.topics[id]; }, { toast: on ? `Marked “${t.t}” as learned.` : 'Unmarked.' })}>I have learned this</Checkbox>
        </div>
      </header>
      <div className={v.panel}>
        <h3 className={v.h3}>Where to learn it</h3>
        {!t.own && <p className={v.muted}>Taught as part of {trail.length ? `“${trail[trail.length - 1].t}”` : 'the competency'}: the same sections cover it.</p>}
        {res.length === 0 ? <p className={v.muted}>The competency's core resources cover this.</p> : (
          <ul className={v.resList}>
            {res.map(({ r, s }) => (
              <li key={r.id + s} className={`${v.resItem} ${progress.resources[r.id] ? v.resDone : ''}`}>
                <div className={v.resBody}>
                  <p className={v.resUse}>{s || 'Relevant sections'}</p>
                  <p className={v.resFrom}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}<ExternalIcon className={v.ext} /></a></p>
                  <p className={v.resMeta}><CostBadge r={r} /> <span>{r.provider}</span><button type="button" className={v.linkBtn} onClick={() => openItem('r', r.id)}>Everything this resource teaches</button></p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {kids.length > 0 && (
          <>
            <h3 className={v.h3}>Inside this topic <span className={v.count}>{kids.length}</span></h3>
            <div className={v.chips}>
              {kids.map((k) => (
                <button key={k.id} type="button" className={v.topicChip} onClick={() => openItem('t', k.id)}>
                  {progress.topics?.[k.id] && <span aria-hidden="true">✓ </span>}{k.t}{k.type !== 'concept' && <span className={v.chipType}>{TYPE[k.type]}</span>}
                </button>
              ))}
            </div>
          </>
        )}
        <h3 className={v.h3}>Part of</h3>
        <p><button type="button" className={v.linkBtn} onClick={() => openItem('c', c.id)}>{c.id} · {c.title}</button> <span className={v.muted}>· Phase {c.phase}. The competency holds the exercise, criteria and evidence that prove this.</span></p>
        {elsewhere.length > 0 && (
          <>
            <h3 className={v.h3}>Also appears in</h3>
            <div className={v.chips}>
              {elsewhere.slice(0, 8).map((x) => (
                <button key={x.id} type="button" className={v.topicChip} onClick={() => openItem('t', x.id)}>{idx.byId.get(x.comp).title}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
