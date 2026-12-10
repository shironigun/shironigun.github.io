import { useMemo, useState } from 'react';
import { currentPhase } from './logic';
import { TIER_NAME } from './ui';
import { Select, Segmented } from './controls';
import ResourceMap from './canvas/ResourceMap';
import v from './Views.module.css';

const TIER_RANK = { core: 0, recommended: 1, optional: 2, visual: 3, reference: 4, alternative: 5 };
const COST = { free: 'Free', pro: 'Pro', paid: 'Paid' };

// Resources as a data table: one toolbar, sticky header, filters for what matters now.
export default function ResourcesView({ ctx, states }) {
  const { idx, progress, openItem } = ctx;
  const [q, setQ] = useState('');
  const [scope, setScope] = useState(progress.focus.length ? 'focus' : 'phase');
  const [cost, setCost] = useState('');
  const [tier, setTier] = useState('');
  const [done, setDone] = useState('');
  const [mode, setMode] = useState('map');
  const phase = currentPhase(idx, progress);

  const rows = useMemo(() => idx.resources.map((r) => {
    const uses = idx.usedBy.get(r.id) || [];
    const best = uses.reduce((b, u) => (TIER_RANK[u.tier] < TIER_RANK[b] ? u.tier : b), 'alternative');
    const comps = [...new Set(uses.map((u) => u.id))];
    const firstPhase = Math.min(...comps.map((id) => idx.byId.get(id)?.phase || 9));
    return { r, best, comps, firstPhase };
  }), [idx]);

  const list = useMemo(() => rows.filter(({ r, best, comps, firstPhase }) => {
    // Typing a name means "find this", so a search looks across every phase and ignores Show.
    if (!q.trim() && scope === 'focus' && !comps.some((id) => progress.focus.includes(id))) return false;
    if (!q.trim() && scope === 'phase' && firstPhase !== phase) return false;
    if (cost && r.cost !== cost) return false;
    if (tier && best !== tier) return false;
    if (done === 'yes' && !progress.resources[r.id]) return false;
    if (done === 'no' && progress.resources[r.id]) return false;
    if (q.trim() && !`${r.title} ${r.provider} ${r.type}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  }).sort((a, b) => a.firstPhase - b.firstPhase || TIER_RANK[a.best] - TIER_RANK[b.best] || a.r.title.localeCompare(b.r.title)),
    [rows, scope, progress.focus, progress.resources, phase, cost, tier, done, q]);

  // The map draws only resources that teach a mapped topic; the count follows whichever view is open.
  // Keyed on the ids themselves, so the map only redraws (and re-centres) when the set of resources changes.
  const mapKey = list.filter(({ r }) => (idx.resTopics.get(r.id) || []).length).map(({ r }) => r.id).join(',');
  const mapIds = useMemo(() => (mapKey ? mapKey.split(',') : []), [mapKey]);
  const shown = mode === 'map' ? mapIds.length : list.length;

  const counts = { free: 0, pro: 0, paid: 0 };
  rows.forEach(({ r }) => { counts[r.cost] += 1; });

  return (
    <div className={`${v.page} ${mode === 'map' ? v.pageWide : ''}`}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>Resources</h1>
          <p className={v.pageSub}>{rows.length} resources: {counts.free} free, {counts.pro} in DeepLearning.AI Pro, {counts.paid} paid. On the map, each resource fans out into the topics, skills and tools it teaches; open a topic to see every resource that covers it.</p>
        </div>
        <Segmented label="View" value={mode} onChange={setMode} options={[{ value: 'map', label: 'Map' }, { value: 'table', label: 'Table' }]} />
      </header>
      <div className={v.toolbarRow} role="search">
        <label className={v.toolbarSearch}>
          <span className="visually-hidden">Search resources</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, provider or type" />
        </label>
        <Select compact hideLabel label="Show" value={scope} onChange={setScope} options={[{ value: 'focus', label: 'For my focus' }, { value: 'phase', label: `Current phase (${phase})` }, { value: 'all', label: 'All resources' }]} />
        <Select compact hideLabel label="Cost" value={cost} onChange={setCost} options={[{ value: '', label: 'Any cost' }, { value: 'free', label: 'Free' }, { value: 'pro', label: 'DeepLearning.AI Pro' }, { value: 'paid', label: 'Paid' }]} />
        <Select compact hideLabel label="Importance" value={tier} onChange={setTier} options={[{ value: '', label: 'Any importance' }, { value: 'core', label: 'Core' }, { value: 'recommended', label: 'Recommended' }, { value: 'optional', label: 'Optional' }, { value: 'reference', label: 'Reference' }, { value: 'visual', label: 'Visual' }, { value: 'alternative', label: 'Free alternative' }]} />
        <Select compact hideLabel label="Completed" value={done} onChange={setDone} options={[{ value: '', label: 'Done or not' }, { value: 'no', label: 'Not completed' }, { value: 'yes', label: 'Completed' }]} />
        <span className={v.toolbarCount} role="status">{shown} shown{q.trim() && scope !== 'all' ? ', searching all phases' : ''}</span>
      </div>
      {mode === 'map' ? <ResourceMap ctx={ctx} ids={mapIds} scope={scope} searching={!!q.trim()} states={states} /> : list.length === 0 ? (
        <div className={v.emptyBox}>
          <p className={v.emptyTitle}>No resources match</p>
          <p>{q.trim() ? 'Nothing matches that search with these filters.' : scope === 'focus' && !progress.focus.length ? 'Nothing is in your focus yet.' : 'Try fewer filters.'}</p>
          <button type="button" className={v.btnSecondary} onClick={() => { setScope('all'); setCost(''); setTier(''); setDone(''); setQ(''); }}>Show all resources</button>
        </div>
      ) : (
        <div className={v.tableWrap}>
          <table className={v.dataTable}>
            <colgroup><col style={{ width: '40%' }} /><col style={{ width: '13%' }} /><col style={{ width: '15%' }} /><col style={{ width: '16%' }} /><col style={{ width: '9%' }} /><col style={{ width: '7%' }} /></colgroup>
            <thead>
              <tr><th scope="col">Resource</th><th scope="col">Cost</th><th scope="col">Importance</th><th scope="col">Used by</th><th scope="col">Phase</th><th scope="col"><span className="visually-hidden">Completed</span></th></tr>
            </thead>
            <tbody>
              {list.map(({ r, best, comps, firstPhase }) => (
                <tr key={r.id}>
                  <td>
                    <button type="button" className={v.cellTitle} onClick={() => openItem('r', r.id)}>{r.title}</button>
                    <span className={v.cellSub}>{r.provider} · {r.type}{r.duration ? ` · ${r.duration}` : ''}</span>
                  </td>
                  <td><span className={`${v.costDot} ${v[`cost_${r.cost}`]}`}>{COST[r.cost]}{r.price ? ` · ${r.price}` : ''}</span></td>
                  <td className={best === 'core' ? v.strong : ''}>{TIER_NAME[best]}</td>
                  <td>
                    <span className={v.useChips}>
                      {comps.slice(0, 3).map((id) => <button key={id} type="button" className={v.idChipBtn} title={idx.byId.get(id)?.title} onClick={() => openItem('c', id)}>{id}</button>)}
                      {comps.length > 3 && <span className={v.muted}>+{comps.length - 3}</span>}
                    </span>
                  </td>
                  <td className={v.num}>{firstPhase < 9 ? firstPhase : ''}</td>
                  <td>{progress.resources[r.id] && <span className={v.doneMark} aria-label="Completed">✓</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
