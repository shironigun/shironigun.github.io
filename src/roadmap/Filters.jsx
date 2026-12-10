import { PILLAR_ORDER, PILLAR_SHORT, PRIORITY_NAME, LEVEL_NAME } from './ui';
import { Select } from './controls';
import s from './Roadmap.module.css';

export const isFiltering = (f) => Boolean(f.q || f.pillars.length || f.priority || f.target || f.state || f.phase);

export default function Filters({ ctx, count }) {
  const { idx, filters: f, setFilters } = ctx;
  const set = (patch) => setFilters({ ...f, ...patch });
  const togglePillar = (p) => set({ pillars: f.pillars.includes(p) ? f.pillars.filter((x) => x !== p) : [...f.pillars, p] });

  return (
    <div className={s.filters} role="search">
      <label className={s.search}>
        <span className="visually-hidden">Search competencies</span>
        <input
          type="search"
          value={f.q}
          placeholder="Search competencies, topics or resources"
          onChange={(e) => set({ q: e.target.value })}
        />
      </label>
      <fieldset className={s.pillarFilter}>
        <legend className="visually-hidden">Pillars</legend>
        {PILLAR_ORDER.map((p) => (
          <button key={p} type="button" aria-pressed={f.pillars.includes(p)} className={`${s.pillarToggle} ${s[`p_${p}`]}`} onClick={() => togglePillar(p)}>
            {PILLAR_SHORT[p]}
          </button>
        ))}
      </fieldset>
      <div className={s.selects}>
        <Select compact label="Priority" value={f.priority} onChange={(v) => set({ priority: v })} options={[{ value: '', label: 'All priorities' }, ...Object.entries(PRIORITY_NAME).map(([k, v]) => ({ value: k, label: v }))]} />
        <Select compact label="Target level" value={String(f.target)} onChange={(v) => set({ target: v })} options={[{ value: '', label: 'All levels' }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: `L${n} ${LEVEL_NAME[n]}` }))]} />
        <Select compact label="State" value={f.state} onChange={(v) => set({ state: v })} options={[{ value: '', label: 'All states' }, { value: 'available', label: 'Ready to start' }, { value: 'active', label: 'In progress' }, { value: 'locked', label: 'Locked' }, { value: 'held', label: 'Done, waiting on prerequisites' }, { value: 'done', label: 'Demonstrated' }]} />
        <Select compact label="Phase" value={String(f.phase)} onChange={(v) => set({ phase: v })} options={[{ value: '', label: 'All phases' }, ...idx.phases.map((p) => ({ value: String(p.id), label: `${p.id}. ${p.name}` }))]} />
        {isFiltering(f) && (
          <button type="button" className={s.clear} onClick={() => setFilters({ q: '', pillars: [], priority: '', target: '', state: '', phase: '' })}>
            Clear filters
          </button>
        )}
      </div>
      {isFiltering(f) && <p className={s.filterCount} role="status">{count} of {idx.competencies.length} competencies match</p>}
    </div>
  );
}
