import { useMemo, useState } from 'react';
import { CostBadge, TIER_NAME } from './ui';
import s from './Roadmap.module.css';

const TIER_RANK = { core: 0, recommended: 1, optional: 2, alternative: 3 };

export default function ResourcesView({ ctx }) {
  const { idx, progress, openItem } = ctx;
  const [q, setQ] = useState('');
  const [cost, setCost] = useState('');
  const [tier, setTier] = useState('');
  const [pillar, setPillar] = useState('');

  const rows = useMemo(() => idx.resources.map((r) => {
    const uses = idx.usedBy.get(r.id) || [];
    const best = uses.reduce((b, u) => (TIER_RANK[u.tier] < TIER_RANK[b] ? u.tier : b), 'alternative');
    return { r, uses, best, pillars: [...new Set(uses.map((u) => u.id.slice(0, 2)))] };
  }), [idx]);

  const list = rows.filter(({ r, best, pillars }) => {
    if (cost && r.cost !== cost) return false;
    if (tier && best !== tier) return false;
    if (pillar && !pillars.includes(pillar)) return false;
    if (q && !`${r.title} ${r.provider} ${r.type}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a, b) => TIER_RANK[a.best] - TIER_RANK[b.best] || a.r.title.localeCompare(b.r.title));

  const counts = { free: 0, pro: 0, paid: 0 };
  rows.forEach(({ r }) => { counts[r.cost] += 1; });

  return (
    <div className={s.view}>
      <header className={s.viewHead}>
        <h2 className={s.h2}>Resources</h2>
        <p>{rows.length} resources: {counts.free} free, {counts.pro} in DeepLearning.AI Pro, {counts.paid} paid. Core resources are always free or Pro; paid ones are optional and name a free alternative where one exists. Each was verified on the date shown.</p>
      </header>
      <div className={s.filters} role="search">
        <label className={s.search}>
          <span className="visually-hidden">Search resources</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, provider or type" />
        </label>
        <div className={s.selects}>
          <label><span>Cost</span>
            <select value={cost} onChange={(e) => setCost(e.target.value)}>
              <option value="">All</option><option value="free">Free</option><option value="pro">DeepLearning.AI Pro</option><option value="paid">Paid</option>
            </select>
          </label>
          <label><span>Importance</span>
            <select value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="">All</option><option value="core">Core</option><option value="recommended">Recommended</option><option value="optional">Optional</option><option value="alternative">Free alternative only</option>
            </select>
          </label>
          <label><span>Pillar</span>
            <select value={pillar} onChange={(e) => setPillar(e.target.value)}>
              <option value="">All</option>
              <option value="SF">Shared foundations</option>
              {idx.pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <p className={s.filterCount} role="status">{list.length} shown</p>
      </div>
      <ul className={s.resTable}>
        {list.map(({ r, uses, best }) => (
          <li key={r.id} className={s.resRow}>
            <div className={s.resRowMain}>
              <button type="button" className={s.resRowTitle} onClick={() => openItem('r', r.id)}>{r.title}</button>
              <p className={s.resMeta}>
                <CostBadge r={r} /> <span className={`${s.tierName} ${s[`tier_${best}`]}`}>{TIER_NAME[best]}</span> <span>{r.provider} · {r.type}</span>
                {progress.resources[r.id] && <span className={s.doneTag}>Completed</span>}
              </p>
            </div>
            <p className={s.resRowUses}>{uses.map((u) => u.id).filter((v, i, a) => a.indexOf(v) === i).join(', ')}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
