import { PILLAR_ORDER, PILLAR_SHORT, PRIORITY_NAME, LEVEL_NAME } from './ui';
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
        <label>
          <span>Priority</span>
          <select value={f.priority} onChange={(e) => set({ priority: e.target.value })}>
            <option value="">All</option>
            {Object.entries(PRIORITY_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>
          <span>Target level</span>
          <select value={f.target} onChange={(e) => set({ target: e.target.value })}>
            <option value="">All</option>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>L{n} {LEVEL_NAME[n]}</option>)}
          </select>
        </label>
        <label>
          <span>State</span>
          <select value={f.state} onChange={(e) => set({ state: e.target.value })}>
            <option value="">All</option>
            <option value="available">Ready to start</option>
            <option value="active">In progress</option>
            <option value="locked">Locked</option>
            <option value="done">Demonstrated</option>
          </select>
        </label>
        <label>
          <span>Phase</span>
          <select value={f.phase} onChange={(e) => set({ phase: e.target.value })}>
            <option value="">All</option>
            {idx.phases.map((p) => <option key={p.id} value={p.id}>{p.id}. {p.name}</option>)}
          </select>
        </label>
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
