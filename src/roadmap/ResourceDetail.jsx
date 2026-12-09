import { ExternalIcon } from '../components/Icons';
import { update } from './store';
import { CostBadge, TIER_NAME } from './ui';
import { Checkbox } from './controls';
import v from './Views.module.css';

const PRO = { verified: 'Verified included in DeepLearning.AI Pro', unverified: 'Availability unverified', external: 'External or separately paid' };

export default function ResourceDetail({ ctx, id, back }) {
  const { idx, progress, openItem } = ctx;
  const r = idx.resById.get(id);
  const uses = idx.usedBy.get(id) || [];
  const done = Boolean(progress.resources[id]);
  const rows = [
    ['Provider', r.provider],
    ['Type', r.type],
    ['DeepLearning.AI Pro', r.pro ? PRO[r.pro] : null],
    ['Duration', r.duration],
    ['Prerequisites', r.prereqs],
    ['Status', r.status && r.status !== 'current' ? r.status : null],
    ['Last verified', r.verified],
  ].filter(([, x]) => x);

  return (
    <article className={v.detail}>
      <header className={v.detailHead}>
        {back && <button type="button" className={v.backLink} onClick={back.go}>← {back.label}</button>}
        <p className={v.crumb}>Resource · <CostBadge r={r} /></p>
        <h2 id="detail-title" className={v.detailTitle}>{r.title}</h2>
        <div className={v.headActions}>
          <a className={v.btnPrimary} href={r.url} target="_blank" rel="noopener noreferrer">Open resource <ExternalIcon className={v.ext} /></a>
          <Checkbox checked={done} onChange={() => update((d) => { if (done) delete d.resources[id]; else d.resources[id] = true; }, { toast: done ? 'Marked as not completed.' : `Completed. Counts towards ${uses.filter((u) => u.tier === 'core').map((u) => u.id).join(', ') || 'its competencies'}.` })}>
            Completed (the parts the roadmap uses)
          </Checkbox>
        </div>
      </header>
      <div className={v.panel}>
        <h3 className={v.h3}>Why it is here</h3>
        <p>{r.why}</p>
        {r.gaps && (<><h3 className={v.h3}>What it does not cover</h3><p>{r.gaps}</p></>)}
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
                  <div className={v.chips}>
                    {list.map((t) => (
                      <button key={t.id} type="button" className={v.topicChip} onClick={() => openItem('t', t.id)} title={t.res?.find((x) => x.id === id)?.s || ''}>
                        {progress.topics?.[t.id] && <span aria-hidden="true">✓ </span>}{t.t}{t.type !== 'concept' && <span className={v.chipType}>{t.type}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          );
        })()}
        <h3 className={v.h3}>Used for</h3>
        <ul className={v.useList}>
          {uses.map((u) => (
            <li key={`${u.id}-${u.tier}`}>
              <button type="button" className={v.idChipBtn} onClick={() => openItem('c', u.id)}>{u.id}</button>
              <span><strong>{idx.byId.get(u.id).title}</strong> <span className={v.muted}>· {TIER_NAME[u.tier]}: {u.use}</span></span>
            </li>
          ))}
        </ul>
        <h3 className={v.h3}>Details</h3>
        <dl className={v.dl}>
          {rows.map(([k, x]) => (<div key={k}><dt>{k}</dt><dd>{x}</dd></div>))}
          <div><dt>Verified on</dt><dd><a href={r.source} target="_blank" rel="noopener noreferrer">{r.source}</a></dd></div>
        </dl>
      </div>
    </article>
  );
}
