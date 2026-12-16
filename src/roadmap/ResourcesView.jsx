import { Fragment, useMemo, useState } from 'react';
import { update } from './store';
import { currentPhase, tickUnit } from './logic';
import { filterResourceRows, groupNote, placementLine, mapRows, resourceRows, resourceUnits, unmappedCount, visualResources } from './tabModel';
import { costLabel, FORMATS, platformOf, POSITION_NAME } from './ui';
import { Select, Segmented, Checkbox } from './controls';
import ResourceMap from './canvas/ResourceMap';
import v from './Views.module.css';
import cs from './canvas/Canvas.module.css';

// Resources: a full-screen map with its filters in a side panel (like the main map), or a table with a toolbar.
export default function ResourcesView({ ctx, states }) {
  const { idx, progress, openItem } = ctx;
  const [q, setQ] = useState('');
  const [dockSlot, setDockSlot] = useState(null); // the side panel's footer, where the zoom bar can dock
  const [scope, setScope] = useState(progress.focus.length ? 'focus' : 'phase');
  const [cost, setCost] = useState('');
  const [fits, setFits] = useState('');
  const [open, setOpen] = useState(() => new Set()); // table rows whose sections are showing
  const [platform, setPlatform] = useState('');
  const [format, setFormat] = useState('');
  const [done, setDone] = useState('');
  const [visual, setVisual] = useState('');
  const mode = progress.prefs.resView === 'table' ? 'table' : 'map';
  const setMode = (m) => update((d) => { d.prefs.resView = m; });
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const phase = currentPhase(idx, progress);

  // The one first-encounter order (resSeq). Filters below only hide rows; nothing in this file orders them.
  const rows = useMemo(() => resourceRows(idx), [idx]);

  const finding = Boolean(q.trim() || platform);
  const list = useMemo(() => filterResourceRows(rows, { scope, q, platform, format, cost, fits, done, visual }, { focus: progress.focus, phase, progress, visual: visualResources(idx) }),
    [rows, scope, progress, phase, cost, platform, format, fits, done, q, visual, idx]);

  // The map draws only resources that teach a mapped topic; the count follows whichever view is open.
  // Keyed on the ids themselves, so the map only redraws (and re-centres) when the set of resources changes.
  const mapped = mapRows(list);
  const mapKey = mapped.map((x) => x.res).join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mapList = useMemo(() => mapped, [mapKey]);
  // Both memoised on mapList: a fresh array or object each render would redraw and re-centre the map.
  const mapIds = useMemo(() => mapList.map((x) => x.res), [mapList]);
  const mapGroups = useMemo(() => Object.fromEntries(mapList.filter((x) => x.group).map((x) => [x.res, x.group])), [mapList]);
  const omitted = unmappedCount(list);
  const shown = mode === 'map' ? mapIds.length : list.length;

  const counts = { free: 0, extras: 0, paid: 0 };
  rows.forEach(({ r }) => { counts[r.cost] += 1; if (r.cost === 'free' && r.extras) counts.extras += 1; });
  // Platforms with at least three resources, most first; the rest are one search away.
  const platforms = useMemo(() => {
    const n = new Map();
    rows.forEach(({ r }) => { const k = platformOf(r); n.set(k, (n.get(k) || 0) + 1); });
    return [...n].filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); // order-ok: platform chips are a filter control, not a learning order
  }, [rows]);

  const viewSwitch = <Segmented label="View" value={mode} onChange={setMode} options={[{ value: 'map', label: 'Map' }, { value: 'table', label: 'Table' }]} />;
  const filters = (compact) => (
    <>
      <label className={v.toolbarSearch}>
        <span className="visually-hidden">Search resources</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, provider or type" />
      </label>
      <Select compact={compact} hideLabel={compact} label="Show" value={scope} onChange={setScope} options={[{ value: 'focus', label: 'For my focus' }, { value: 'phase', label: `Current phase (${phase})` }, { value: 'all', label: 'All resources' }]} />
      <Select compact={compact} hideLabel={compact} label="Platform" value={platform} onChange={setPlatform} options={[{ value: '', label: 'Any platform' }, ...platforms.map(([k, c]) => ({ value: k, label: `${k} (${c})` }))]} />
      <Select compact={compact} hideLabel={compact} label="Format" value={format} onChange={setFormat} options={[{ value: '', label: 'Any format' }, ...FORMATS.map((f) => ({ value: f.value, label: f.label }))]} />
      <Select compact={compact} hideLabel={compact} label="Cost" value={cost} onChange={setCost} options={[{ value: '', label: 'Any cost' }, { value: 'free', label: 'Free' }, { value: 'extras', label: 'Free, with paid extras' }, { value: 'paid', label: 'Paid' }]} />
      <Select compact={compact} hideLabel={compact} label="Where it fits" value={fits} onChange={setFits} options={[{ value: '', label: 'Anywhere' }, ...Object.entries(POSITION_NAME).map(([value, label]) => ({ value, label }))]} />
      <Select compact={compact} hideLabel={compact} label="Visual" value={visual} onChange={setVisual} options={[{ value: '', label: 'Any' }, { value: 'yes', label: 'Has a visual placement (free)' }]} />
      <Select compact={compact} hideLabel={compact} label="Completed" value={done} onChange={setDone} options={[{ value: '', label: 'Done or not' }, { value: 'no', label: 'Not completed' }, { value: 'yes', label: 'Completed' }]} />
      <span className={v.toolbarCount} role="status">{shown} shown{finding && scope !== 'all' ? ', across all phases' : ''}</span>
    </>
  );
  const summary = `${rows.length} resources: ${counts.free} free (${counts.extras} of them sell extras such as certificates), ${counts.paid} paid.`;

  // The map: the same full-screen frame as the main map, with a side panel that hides.
  if (mode === 'map') {
    return (
      <div className={cs.workspace}>
        <aside className={`${cs.sidebar} ${collapsed ? cs.sidebarCollapsed : ''}`} aria-label="Resource view and filters">
          <button type="button" className={cs.collapse} onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? 'Show view and filters' : 'Hide view and filters'}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            <span className={cs.collapseLabel}>{collapsed ? 'View and filters' : 'Hide'}</span>
          </button>
          {!collapsed && (
            <div className={cs.sideScroll}>
              <div className={cs.stats}>
                <h1 className={cs.statsLine}>Resources</h1>
                <p className={cs.statsSub}>{summary}</p>
                {omitted > 0 && <p className={cs.statsSub}>{omitted} resource{omitted === 1 ? '' : 's'} teach{omitted === 1 ? 'es' : ''} no mapped topic; {omitted === 1 ? 'it is' : 'they are'} available in the table.</p>}
              </div>
              {viewSwitch}
              <div className={v.sideFilters} role="search">{filters(false)}</div>
            </div>
          )}
          <div ref={setDockSlot} className={cs.dockSlot} />
        </aside>
        <ResourceMap ctx={ctx} ids={mapIds} groups={mapGroups} scope={scope} searching={finding} states={states} dockSlot={dockSlot} />
      </div>
    );
  }

  return (
    <div className={v.page}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>Resources</h1>
          <p className={v.pageSub}>{summary}</p>
        </div>
        {viewSwitch}
      </header>
      <div className={v.toolbarRow} role="search">{filters(true)}</div>
      {list.length === 0 ? (
        <div className={v.emptyBox}>
          <p className={v.emptyTitle}>No resources match</p>
          <p>{finding ? 'Nothing matches with these filters.' : scope === 'focus' && !progress.focus.length ? 'Nothing is in your focus yet.' : 'Try fewer filters.'}</p>
          <button type="button" className={v.btnSecondary} onClick={() => { setScope('all'); setCost(''); setPlatform(''); setFormat(''); setFits(''); setDone(''); setVisual(''); setQ(''); }}>Show all resources</button>
        </div>
      ) : (
        <div className={v.tableWrap}>
          <table className={v.dataTable}>
            <colgroup><col style={{ width: '40%' }} /><col style={{ width: '13%' }} /><col style={{ width: '15%' }} /><col style={{ width: '16%' }} /><col style={{ width: '9%' }} /><col style={{ width: '7%' }} /></colgroup>
            <thead>
              <tr><th scope="col">Resource</th><th scope="col">Cost</th><th scope="col">First used</th><th scope="col">Used by</th><th scope="col">Phase</th><th scope="col">Done</th></tr>
            </thead>
            <tbody>
              {list.map((row, i) => {
                const { r } = row;
                const note = row.group && row.group !== list[i - 1]?.group ? groupNote(idx, row.group) : null;
                const u = resourceUnits(idx, progress, r);
                const isOpen = open.has(r.id);
                const toggle = () => setOpen((o) => { const n = new Set(o); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; });
                const where = row.kind === 'topic' ? `Topic resource, after ${row.after}` : row.kind === 'project' ? `Project resource, after ${row.after}` : row.kind === 'unattached' ? 'Not attached' : null;
                const again = row.usedAgain.slice(0, 2);
                return (
                  <Fragment key={r.id}>
                    {note && (
                      <tr className={v.groupRow}><th colSpan={6} scope="colgroup"><strong>{note.title}</strong> · {note.note}{note.comps.length > 0 && ` (${note.comps.join(', ')})`}</th></tr>
                    )}
                    <tr>
                      <td>
                        <button type="button" className={v.cellTitle} onClick={() => openItem('r', r.id)}>{r.title}</button>
                        <span className={v.cellSub}>{r.provider} · {r.type}{r.duration ? ` · ${r.duration}` : ''}</span>
                        {again.length > 0 && (
                          <span className={v.cellSub}>Used again in {again.map((x) => placementLine(idx, r.id, x)).join('; ')}{row.usedAgain.length > 2 ? `; +${row.usedAgain.length - 2} more` : ''}</span>
                        )}
                      </td>
                      <td><span className={`${v.costDot} ${v[`cost_${r.cost}`]}`}>{costLabel(r)}</span></td>
                      <td>
                        {row.first ? (
                          <>
                            <button type="button" className={v.idChipBtn} title={idx.byId.get(row.first.comp)?.title} onClick={() => openItem('c', row.first.comp)}>{row.first.comp}</button>
                            {row.first.position && <span className={v.cellSub}>{POSITION_NAME[row.first.position]}</span>}
                          </>
                        ) : <span className={v.muted}>{where}</span>}
                      </td>
                      <td>
                        <span className={v.useChips}>
                          {row.comps.slice(0, 3).map((id) => <button key={id} type="button" className={v.idChipBtn} title={idx.byId.get(id)?.title} onClick={() => openItem('c', id)}>{id}</button>)}
                          {row.comps.length > 3 && <span className={v.muted}>+{row.comps.length - 3}</span>}
                        </span>
                      </td>
                      <td className={v.num}>{row.phase ?? ''}</td>
                      <td>
                        <button type="button" className={v.linkBtn} aria-expanded={isOpen} aria-label={`${r.title}: ${u.done} of ${u.total} done, ${isOpen ? 'hide' : 'show'} ${u.total === 1 ? 'tick' : 'sections'}`} onClick={toggle}>
                          {u.done === u.total ? <span className={v.doneMark} aria-hidden="true">✓</span> : null} {u.done}/{u.total}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className={v.unitRow}>
                        <td colSpan={6}>
                          <ul className={v.useList}>
                            {u.units.map((x) => (
                              <li key={x.unit}>
                                <Checkbox checked={x.done} label={`Mark ${x.title} completed`} onChange={() => update((d) => { tickUnit(idx, d, x.unit, !x.done); }, { toast: x.done ? 'Marked as not completed.' : 'Marked as completed.' })}>{x.title}</Checkbox>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
