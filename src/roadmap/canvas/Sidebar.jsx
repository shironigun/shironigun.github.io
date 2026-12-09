import { useState } from 'react';
import { pillarProgress } from '../logic';
import { update } from '../store';
import { PILLAR_ORDER, PILLAR_SHORT, PRIORITY_NAME, LEVEL_NAME, STATE_NAME, StateIcon, pillarName } from '../ui';
import { isFiltering } from '../Filters';
import s from './Canvas.module.css';

const EMPTY = { q: '', pillars: [], priority: '', target: '', state: '', phase: '' };

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={s.sideSection}>
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.sideToggle}>
          {title}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </h2>
      {open && <div className={s.sideBody}>{children}</div>}
    </section>
  );
}

export default function Sidebar({ ctx, states, visible, onPhase, onFind, currentPhase }) {
  const { idx, progress, filters: f, setFilters } = ctx;
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const set = (patch) => setFilters({ ...f, ...patch });
  const all = pillarProgress(idx, progress);

  return (
    <aside className={`${s.sidebar} ${collapsed ? s.sidebarCollapsed : ''}`} aria-label="Roadmap controls">
      <button type="button" className={s.collapse} onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? 'Show controls' : 'Hide controls'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <span className={s.collapseLabel}>{collapsed ? 'Filters and phases' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div className={s.sideScroll}>
          <div className={s.overall}>
            <div className={s.ring} style={{ '--pct': `${all.pct * 360}deg` }} aria-hidden="true"><span>{Math.round(all.pct * 100)}%</span></div>
            <div>
              <p className={s.overallBig}>{all.demonstrated} / {all.total}</p>
              <p className={s.overallSmall}>competencies demonstrated</p>
              <p className={s.overallSmall}>About {idx.meta.hours.toLocaleString()} h · {idx.meta.months} months at 13-20 h a week</p>
            </div>
          </div>

          <Section title="Pillars">
            <ul className={s.pillarList}>
              {PILLAR_ORDER.map((p) => {
                const pp = pillarProgress(idx, progress, p);
                const on = f.pillars.includes(p);
                return (
                  <li key={p}>
                    <button
                      type="button"
                      aria-pressed={on}
                      className={`${s.pillarRow} ${s[`p_${p}`]}`}
                      onClick={() => set({ pillars: on ? f.pillars.filter((x) => x !== p) : [...f.pillars, p] })}
                      title={on ? 'Showing only selected pillars. Click to remove.' : 'Click to show only this pillar'}
                    >
                      <span className={s.pillarDot} />
                      <span className={s.pillarLabel}>{pillarName(idx, p)}</span>
                      <span className={s.pillarNum}>{pp.demonstrated}/{pp.total}</span>
                      <span className={s.pillarBar}><span style={{ width: `${pp.pct * 100}%` }} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={s.sideNote}>Click a pillar to show only it. Click again to remove.</p>
          </Section>

          <Section title="Find">
            <form className={s.find} onSubmit={(e) => { e.preventDefault(); onFind(); }} role="search">
              <label className="visually-hidden" htmlFor="rm-search">Search competencies, topics and resources</label>
              <input id="rm-search" type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search, then press Enter to fly there" />
            </form>
            <div className={s.sideSelects}>
              <label><span>Priority</span>
                <select value={f.priority} onChange={(e) => set({ priority: e.target.value })}>
                  <option value="">All</option>
                  {Object.entries(PRIORITY_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label><span>Target level</span>
                <select value={f.target} onChange={(e) => set({ target: e.target.value })}>
                  <option value="">All</option>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>L{n} {LEVEL_NAME[n]}</option>)}
                </select>
              </label>
              <label><span>State</span>
                <select value={f.state} onChange={(e) => set({ state: e.target.value })}>
                  <option value="">All</option>
                  <option value="available">Ready to start</option>
                  <option value="active">In progress</option>
                  <option value="locked">Locked</option>
                  <option value="done">Demonstrated</option>
                </select>
              </label>
            </div>
            {isFiltering(f) && (
              <div className={s.matchRow}>
                <span role="status">{visible.size} match</span>
                <button type="button" onClick={onFind}>Show matches</button>
                <button type="button" onClick={() => setFilters(EMPTY)}>Clear</button>
              </div>
            )}
          </Section>

          <Section title="Phases">
            <ol className={s.phaseList}>
              {idx.phases.map((ph) => {
                const list = idx.competencies.filter((c) => c.phase === ph.id);
                const done = list.filter((c) => states[c.id] === 'done').length;
                return (
                  <li key={ph.id}>
                    <button type="button" className={`${s.phaseRow} ${ph.id === currentPhase ? s.phaseCurrent : ''}`} onClick={() => onPhase(ph.id)}>
                      <span className={s.phaseNum}>{ph.id}</span>
                      <span className={s.phaseText}>
                        <span className={s.phaseName}>{ph.name}</span>
                        <span className={s.phaseMeta}>{done}/{list.length} · about {ph.months} months{ph.id === currentPhase ? ' · you are here' : ''}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Section>

          <Section title="Legend" defaultOpen={false}>
            <ul className={s.legend}>
              {['available', 'active', 'locked', 'done'].map((st) => <li key={st}><StateIcon state={st} /> {STATE_NAME[st]}</li>)}
              <li><span className={`${s.lineKey}`} /> Essential branch</li>
              <li><span className={`${s.lineKey} ${s.lineDashed}`} /> Important or specialised</li>
              <li><span className={`${s.lineKey} ${s.lineNeeds}`} /> Required first</li>
              <li><span className={`${s.lineKey} ${s.lineHelps}`} /> Helps first</li>
              <li><span className={`${s.lineKey} ${s.lineUnlocks}`} /> Unlocks</li>
              <li><span className={s.levelKey}>L3</span> Target level: L1 Understand, L2 Apply, L3 Evaluate, L4 Lead</li>
            </ul>
          </Section>

          <Section title="Display" defaultOpen={false}>
            <label className={s.switch}>
              <input type="checkbox" checked={progress.prefs.topics !== false} onChange={(e) => update((d) => { d.prefs.topics = e.target.checked; })} />
              <span>Show topics inside each competency</span>
            </label>
            <label className={s.switch}>
              <input type="checkbox" checked={progress.prefs.deps !== false} onChange={(e) => update((d) => { d.prefs.deps = e.target.checked; })} />
              <span>Draw dependency lines on hover</span>
            </label>
            <p className={s.sideNote}>Prefer a list? Switch to <button type="button" className="link-quiet" onClick={() => update((d) => { d.prefs.layout = 'grid'; })}>the grid layout</button>, which works well with a screen reader.</p>
          </Section>
          <p className={s.sideFoot}>{PILLAR_ORDER.map((p) => PILLAR_SHORT[p]).join(' · ')}</p>
        </div>
      )}
    </aside>
  );
}
