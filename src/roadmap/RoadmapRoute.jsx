import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { curriculum, ladder, layers } from './data';
import { currentPhase, indexCurriculum } from './logic';
import { initStore, useProgress } from './store';
import { startSync } from './sync';
import Toolbar from './Toolbar';
import MapView from './MapView';
import CanvasView from './canvas/CanvasView';
import { useMapData } from './mapData';
import TodayView from './TodayView';
import ProjectsView from './ProjectsView';
import ResourcesView from './ResourcesView';
import LadderView from './LadderView';
import MethodView from './MethodView';
import Drawer, { ToastHost } from './Drawer';
import SearchPalette from './SearchPalette';
import Onboarding from './Onboarding';
import DurabilityBanner from './DurabilityBanner';
import { ConfirmProvider } from './controls';
import v from './Views.module.css';

// /roadmap: a personal professional-development roadmap. Reached only by its address:
// no link from the site, not in the sitemap, and marked noindex.

const idx = indexCurriculum(curriculum, layers);
initStore(curriculum);
startSync(); // GitHub gist sync, when this browser is connected (sync.js)

const VIEWS = [
  { id: 'today', name: 'Overview' },
  { id: 'map', name: 'Map' },
  { id: 'ladder', name: 'Ladder' },
  { id: 'projects', name: 'Projects' },
  { id: 'resources', name: 'Resources' },
];
// The method page is a view you reach by link, not a toolbar tab.
const ROUTES = [...VIEWS, { id: 'method', name: 'How this roadmap is ordered' }];
const INSPECTOR = 520;

function readUrl() {
  const q = new URLSearchParams(window.location.search);
  const view = ROUTES.some((x) => x.id === q.get('view')) ? q.get('view') : q.get('c') ? 'map' : 'today';
  const open = q.get('c') ? { kind: 'c', id: curriculum.merged?.[q.get('c')] || q.get('c') } : q.get('p') ? { kind: 'p', id: q.get('p') } : q.get('r') ? { kind: 'r', id: q.get('r') } : q.get('t') ? { kind: 't', id: q.get('t') } : q.get('h') ? { kind: 'h', id: q.get('h') } : null;
  const valid = open && ((open.kind === 'c' && idx.byId.has(open.id)) || (open.kind === 'p' && idx.projById.has(open.id)) || (open.kind === 'r' && idx.resById.has(open.id)) || (open.kind === 't' && idx.topicById.has(open.id)) || (open.kind === 'h' && idx.chById.has(open.id)));
  const rung = ladder.rungs.some((r) => r.id === q.get('rung')) ? q.get('rung') : null;
  const anchor = view === 'method' && /^phase-[1-9]$/.test(window.location.hash.slice(1)) ? window.location.hash.slice(1) : null;
  const at = !rung && ladder.rungs.some((r) => r.id === q.get('at')) ? q.get('at') : null;
  return { view, open: valid ? open : null, rung, at, anchor };
}

function writeUrl({ view, open, rung, at, anchor }, push) {
  const q = new URLSearchParams();
  if (view !== 'today') q.set('view', view);
  if (view === 'ladder' && rung) q.set('rung', rung);
  else if (view === 'ladder' && at) q.set('at', at);
  if (open) q.set(open.kind, open.id);
  const url = `/roadmap${q.toString() ? `?${q}` : ''}${view === 'method' && anchor ? `#${anchor}` : ''}`;
  if (url === window.location.pathname + window.location.search) return;
  window.history[push ? 'pushState' : 'replaceState']({}, '', url);
}

const EMPTY_FILTERS = { q: '', pillars: [], priority: '', target: '', state: '', phase: '' };
const titleOf = (o) => (o.kind === 'c' ? idx.byId.get(o.id)?.title : o.kind === 'p' ? idx.projById.get(o.id)?.name : o.kind === 't' ? idx.topicById.get(o.id)?.t : o.kind === 'h' ? idx.chById.get(o.id)?.title : idx.resById.get(o.id)?.title);

export default function RoadmapRoute() {
  const progress = useProgress();
  const [loc, setLoc] = useState(readUrl);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState(false);
  const [help, setHelp] = useState(!progress.meta.onboarded);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1100px)').matches);
  const trail = useRef([]);

  useEffect(() => {
    document.title = 'Roadmap: AI Product Leadership';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    const onPop = () => setLoc(readUrl());
    const m = window.matchMedia('(min-width: 1100px)');
    const onWide = () => setWide(m.matches);
    window.addEventListener('popstate', onPop);
    m.addEventListener('change', onWide);
    return () => { robots.remove(); window.removeEventListener('popstate', onPop); m.removeEventListener('change', onWide); };
  }, []);

  const go = useCallback((next, push = true) => {
    setLoc((prev) => {
      const merged = { ...prev, ...next };
      if (next.view && !('rung' in next)) merged.rung = null;
      if (next.view && !('at' in next)) merged.at = null;
      if (next.view && !('anchor' in next)) merged.anchor = null;
      writeUrl(merged, push);
      return merged;
    });
  }, []);

  const openItem = useCallback((kind, id) => {
    setLoc((prev) => {
      if (prev.open && !(prev.open.kind === kind && prev.open.id === id)) trail.current = [...trail.current, prev.open].slice(-10);
      const merged = { ...prev, open: { kind, id } };
      writeUrl(merged, true);
      return merged;
    });
  }, []);
  const close = useCallback(() => { trail.current = []; go({ open: null }); }, [go]);
  const prev = trail.current[trail.current.length - 1];
  const back = loc.open && prev ? { label: `Back to ${titleOf(prev)}`, go: () => { trail.current = trail.current.slice(0, -1); go({ open: prev }); } } : null;

  const ctx = useMemo(() => ({ idx, ladder, progress, openItem, filters, setFilters, go, openSearch: () => setSearch(true) }), [progress, openItem, filters, go]);
  const { states, visible } = useMapData(idx, progress, filters);
  const phase = currentPhase(idx, progress);
  // Full-screen canvas frame: the main map, the Resources tab when it shows its map, and a rung's map.
  const canvas = (loc.view === 'map' && progress.prefs.layout !== 'grid') || (loc.view === 'resources' && progress.prefs.resView !== 'table')
    || (loc.view === 'ladder' && (!loc.rung || progress.prefs.rungView !== 'list')); // the ladder screen, and a rung's own map
  const selected = loc.open?.kind === 'c' ? loc.open.id : null;
  const selectedTopic = loc.open?.kind === 't' ? loc.open.id : null;
  // On Projects the detail is a pop-up side panel at every width (with a backdrop and the page behind it locked);
  // the map and ladder keep it docked so the map stays in view beside it.
  const docked = wide && Boolean(loc.open) && loc.view !== 'projects';

  // Keyboard shortcuts: / or Ctrl K search; T M L P R switch views (not while typing).
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"], [role="combobox"]');
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearch(true); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey || search || help) return;
      const map = { o: 'today', t: 'today', m: 'map', l: 'ladder', p: 'projects', r: 'resources' };
      if (map[e.key]) go({ view: map[e.key] }, false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [go, search, help]);

  const onPick = (r) => {
    setSearch(false);
    if (r.kind === 'c' || r.kind === 't') go({ view: 'map', open: { kind: r.kind, id: r.id } });
    else openItem(r.kind, r.id);
  };

  return (
    <ConfirmProvider>
      <div className={`${v.app} ${canvas ? v.appCanvas : ''}`}>
        <a href="#roadmap-main" className="skip-link">Skip to the content</a>
        <Toolbar ctx={ctx} views={VIEWS} view={loc.view} onView={(x) => go({ view: x }, false)} onSearch={() => setSearch(true)} onHelp={() => setHelp(true)} />
        <DurabilityBanner />
        <div className={`${v.body} ${docked ? v.bodyDocked : ''}`} style={{ '--inspector': `${INSPECTOR}px` }}>
          <main id="roadmap-main" tabIndex={-1} className={canvas ? v.mainCanvas : v.main}>
            {loc.view === 'today' && <TodayView ctx={ctx} />}
            {canvas && loc.view === 'map' && <CanvasView ctx={ctx} selected={selected} selectedTopic={selectedTopic} states={states} visible={visible} currentPhase={phase} inspectorWidth={0} />}
            {loc.view === 'map' && !canvas && <MapView ctx={ctx} selected={selected} />}
            {loc.view === 'ladder' && <LadderView ctx={ctx} rungId={loc.rung} atId={loc.at} states={states} currentPhase={phase} selected={selected} />}
            {loc.view === 'projects' && <ProjectsView ctx={ctx} selectedProject={loc.open?.kind === 'p' ? loc.open.id : null} selectedChallenge={loc.open?.kind === 'h' ? loc.open.id : null} />}
            {loc.view === 'resources' && <ResourcesView ctx={ctx} states={states} />}
            {loc.view === 'method' && <MethodView ctx={ctx} anchor={loc.anchor} />}
          </main>
          <Drawer ctx={ctx} open={loc.open} onClose={close} docked={docked} back={back} />
        </div>
        <nav className={v.bottomNav} aria-label="Roadmap views (bottom)">
          {VIEWS.map((x) => (
            <button key={x.id} type="button" aria-current={loc.view === x.id ? 'page' : undefined} onClick={() => go({ view: x.id }, false)}>{x.name}</button>
          ))}
        </nav>
        {search && <SearchPalette ctx={ctx} onClose={() => setSearch(false)} onPick={onPick} />}
        {help && <Onboarding ctx={ctx} onDone={() => setHelp(false)} />}
        <ToastHost />
      </div>
    </ConfirmProvider>
  );
}
