import { ExternalIcon } from '../components/Icons';
import { update } from './store';
import { CostBadge, TIER_NAME } from './ui';
import s from './Roadmap.module.css';

const PRO = { verified: 'Verified included in DeepLearning.AI Pro', unverified: 'Availability unverified', external: 'External or separately paid' };

export default function ResourceDetail({ ctx, id }) {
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
  ].filter(([, v]) => v);

  return (
    <article className={s.detail}>
      <header className={s.detailHead}>
        <p className={s.detailKicker}>Resource</p>
        <h2 id="detail-title" className={s.detailTitle}>{r.title}</h2>
        <p className={s.resMeta}><CostBadge r={r} /></p>
        <p><a className="btn btn-primary" href={r.url} target="_blank" rel="noopener noreferrer">Open resource <ExternalIcon /></a></p>
      </header>
      <section className={s.block}>
        <dl className={s.dl}>
          {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
          <div><dt>Verified on</dt><dd><a href={r.source} target="_blank" rel="noopener noreferrer">{r.source}</a></dd></div>
        </dl>
        <h3 className={s.h3}>Why it is here</h3>
        <p>{r.why}</p>
        {r.gaps && (<><h3 className={s.h3}>What it does not cover</h3><p>{r.gaps}</p></>)}
        {r.note && (<div className={s.warn} role="note"><p><strong>Note:</strong> {r.note}</p></div>)}
        <label className={s.checkRow}>
          <input type="checkbox" checked={done} onChange={() => update((d) => { if (done) delete d.resources[id]; else d.resources[id] = true; })} />
          <span>I have completed the parts of this resource the roadmap uses</span>
        </label>
      </section>
      <section className={s.block}>
        <h3 className={s.h3}>Used for</h3>
        <ul className={s.useList}>
          {uses.map((u) => {
            const c = idx.byId.get(u.id);
            return (
              <li key={`${u.id}-${u.tier}`}>
                <button type="button" className={s.chip} onClick={() => openItem('c', u.id)}>
                  <span className={s.chipId}>{u.id}</span><span>{c.title}</span>
                </button>
                <span className={s.muted}> {TIER_NAME[u.tier]}: {u.use}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
