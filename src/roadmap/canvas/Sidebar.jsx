import { useState } from 'react';
import { nextAction, pillarProgress } from '../logic';
import { focusInOrder } from '../tabModel';
import { update } from '../store';
import { PILLAR_ORDER, PRIORITY_NAME, LEVEL_NAME, pillarName } from '../ui';
import { isFiltering } from '../Filters';
import { Select, Switch, Segmented } from '../controls';
import { Glyph } from './nodes';
import s from './Canvas.module.css';

const EMPTY = { q: '', pillars: [], priority: '', target: '', state: '', phase: '' };
const STATE_LABEL = { available: 'Ready to start', active: 'In progress', locked: 'Locked', held: 'Done, waiting on prerequisites', done: 'Demonstrated' };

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

const PATHS = [{ value: 'all', label: 'Combined' }, { value: 'PM', label: 'Product' }, { value: 'AI', label: 'Applied AI' }, { value: 'EV', label: 'Evaluation' }, { value: 'GV', label: 'Governance' }];
const DETAIL = [{ value: '0', label: 'Competencies' }, { value: '1', label: 'Main topics' }, { value: '3', label: 'Every level' }];

export default function Sidebar({ dockRef, ctx, states, visible, onPhase, onFly, currentPhase, path, detail }) {
  const { idx, progress, filters: f, setFilters, openItem, openSearch } = ctx;
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const set = (patch) => setFilters({ ...f, ...patch });
  const all = pillarProgress(idx, progress);
  const chips = [
    ...f.pillars.map((p) => ({ k: `p-${p}`, label: pillarName(idx, p), clear: () => set({ pillars: f.pillars.filter((x) => x !== p) }) })),
    f.priority && { k: 'pr', label: PRIORITY_NAME[f.priority], clear: () => set({ priority: '' }) },
    f.target && { k: 'tg', label: `L${f.target} ${LEVEL_NAME[f.target]}`, clear: () => set({ target: '' }) },
    f.state && { k: 'st', label: STATE_LABEL[f.state], clear: () => set({ state: '' }) },
    f.q && { k: 'q', label: `“${f.q}”`, clear: () => set({ q: '' }) },
  ].filter(Boolean);

  return (
    <aside className={`${s.sidebar} ${collapsed ? s.sidebarCollapsed : ''}`} aria-label="Roadmap navigator">
      <button type="button" className={s.collapse} onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? 'Show navigator' : 'Hide navigator'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <span className={s.collapseLabel}>{collapsed ? 'Focus, phases and filters' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div className={s.sideScroll}>
          <div className={s.stats}>
            <p className={s.statsLine}>{all.demonstrated} of {all.total} demonstrated · Phase {currentPhase} of {idx.phases.length}</p>
            <div className={s.meter} role="img" aria-label={`${all.demonstrated} of ${all.total} demonstrated`}><span style={{ width: `${(all.demonstrated / all.total) * 100}%` }} /></div>
            <p className={s.statsSub}>About {idx.meta.hours.toLocaleString()} h in total · {idx.meta.months} months at 13-20 h a week</p>
          </div>

          <div className={s.pathBox}>
            <p className={s.pathLabel}>Path</p>
            <div className={s.pathGrid} role="radiogroup" aria-label="Roadmap path">
              {PATHS.map((p) => (
                <button key={p.value} type="button" role="radio" aria-checked={path === p.value} tabIndex={path === p.value ? 0 : -1}
                  className={`${s.pathBtn} ${p.value !== 'all' ? s['p_' + p.value] : ''}`}
                  onClick={() => update((d) => { d.prefs.path = p.value; })}
                  onKeyDown={(e) => {
                    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
                    e.preventDefault();
                    const i = PATHS.findIndex((x) => x.value === path);
                    const n = PATHS[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : PATHS.length - 1)) % PATHS.length];
                    update((d) => { d.prefs.path = n.value; });
                  }}>
                  {p.value !== 'all' && <span className={s.pillarBarV} aria-hidden="true" />}{p.label}
                </button>
              ))}
            </div>
            <Segmented label="Detail" value={String(detail)} onChange={(v) => update((d) => { d.prefs.detail = { ...(d.prefs.detail || {}), [path]: Number(v) }; })} options={DETAIL} vertical />
            <p className={s.sideNote}>{path === 'all' ? 'All four pillars and the shared foundations, phase by phase.' : 'This pillar on its own, with the shared foundations it builds on. Sections are its skill groups.'}</p>
          </div>

          <button type="button" className={s.searchBtn} onClick={openSearch}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            Search the roadmap
            <span className={s.kbd} aria-hidden="true">/</span>
          </button>

          <Section title="My focus">
            {progress.focus.length === 0 ? (
              <p className={s.emptyMini}>Pin up to three competencies to keep them here. Open one and choose “Add to focus”.</p>
            ) : (
              <ul className={s.focusList}>
                {focusInOrder(idx, progress).map((id) => {
                  const c = idx.byId.get(id);
                  return (
                    <li key={id}>
                      <button type="button" className={`${s.focusRow} ${s[`p_${c.pillar}`]}`} onClick={() => { onFly(id); openItem('c', id); }}>
                        <Glyph state={states[id]} />
                        <span className={s.focusTitle}>{c.title}</span>
                        <span className={s.focusNext}>{nextAction(idx, progress, id).text}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Phases">
            <ol className={s.stepper}>
              {idx.phases.map((ph) => {
                const list = idx.competencies.filter((c) => c.phase === ph.id);
                const done = list.filter((c) => states[c.id] === 'done').length;
                const cls = done === list.length ? s.stepDone : ph.id === currentPhase ? s.stepCurrent : '';
                return (
                  <li key={ph.id}>
                    <button type="button" className={`${s.stepRow} ${cls}`} onClick={() => onPhase(ph.id)} aria-current={ph.id === currentPhase ? 'step' : undefined}>
                      <span className={s.stepNum}>{ph.id}</span>
                      <span className={s.stepText}>
                        <span className={s.stepName}>{ph.name}</span>
                        <span className={s.stepMeta}>{done}/{list.length} · about {ph.months} months{ph.id === currentPhase ? ' · you are here' : ''}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Section>

          <Section title="Pillars">
            <ul className={s.pillarList}>
              {PILLAR_ORDER.map((p) => {
                const pp = pillarProgress(idx, progress, p);
                const on = f.pillars.includes(p);
                return (
                  <li key={p}>
                    <button type="button" aria-pressed={on} className={`${s.pillarRow} ${s[`p_${p}`]}`}
                      onClick={() => set({ pillars: on ? f.pillars.filter((x) => x !== p) : [...f.pillars, p] })}>
                      <span className={s.pillarBarV} aria-hidden="true" />
                      <span className={s.pillarLabel}>{pillarName(idx, p)}</span>
                      <span className={s.pillarNum}>{pp.demonstrated}/{pp.total}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={s.sideNote}>Select pillars to show only them on the map.</p>
          </Section>

          <Section title="Filters" defaultOpen={false}>
            <div className={s.sideSelects}>
              <Select compact label="Priority" value={f.priority} onChange={(v) => set({ priority: v })}
                options={[{ value: '', label: 'All priorities' }, ...Object.entries(PRIORITY_NAME).map(([k, v]) => ({ value: k, label: v }))]} />
              <Select compact label="Target level" value={String(f.target)} onChange={(v) => set({ target: v })}
                options={[{ value: '', label: 'All levels' }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: `L${n} ${LEVEL_NAME[n]}` }))]} />
              <Select compact label="State" value={f.state} onChange={(v) => set({ state: v })}
                options={[{ value: '', label: 'All states' }, ...Object.entries(STATE_LABEL).map(([k, v]) => ({ value: k, label: v }))]} />
            </div>
          </Section>
          {chips.length > 0 && (
            <div className={s.filterChips} aria-label="Active filters">
              {chips.map((c) => (
                <button key={c.k} type="button" className={s.filterChip} onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                  {c.label}<span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className={s.filterChip} onClick={() => setFilters(EMPTY)}>Clear all</button>
              {isFiltering(f) && <span className={s.sideNote} role="status">{visible.size} match{visible.size === 1 ? '' : 'es'}</span>}
            </div>
          )}

          <Section title="Display" defaultOpen={false}>
            <Switch checked={progress.prefs.deps !== false} onChange={(v) => update((d) => { d.prefs.deps = v; })}>Draw dependency lines on hover</Switch>
            <p className={s.sideNote}>Prefer a list? Use <button type="button" className="link-quiet" onClick={() => update((d) => { d.prefs.layout = 'grid'; })}>the list layout</button>, which suits screen readers.</p>
          </Section>
        </div>
      )}
      <div ref={dockRef} className={s.dockSlot} />
    </aside>
  );
}
