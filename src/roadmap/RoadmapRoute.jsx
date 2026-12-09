import { useCallback, useEffect, useMemo, useState } from 'react';
import curriculum from '../content/roadmap/curriculum.json';
import { currentPhase, indexCurriculum } from './logic';
import { initStore, useProgress } from './store';
import Toolbar from './Toolbar';
import MapView from './MapView';
import CanvasView from './canvas/CanvasView';
import { useMapData } from './mapData';
import Overview from './Overview';
import ProjectsView from './ProjectsView';
import ResourcesView from './ResourcesView';
import Drawer from './Drawer';
import s from './Roadmap.module.css';

// /roadmap: a personal professional-development roadmap. Reached only by its address:
// no link from the site, not in the sitemap, and marked noindex.

const idx = indexCurriculum(curriculum);
initStore(curriculum);

const VIEWS = [
  { id: 'map', name: 'Roadmap' },
  { id: 'overview', name: 'Progress' },
  { id: 'projects', name: 'Projects' },
  { id: 'resources', name: 'Resources' },
];

function readUrl() {
  const q = new URLSearchParams(window.location.search);
  const view = VIEWS.some((v) => v.id === q.get('view')) ? q.get('view') : 'map';
  const open = q.get('c') ? { kind: 'c', id: q.get('c') } : q.get('p') ? { kind: 'p', id: q.get('p') } : q.get('r') ? { kind: 'r', id: q.get('r') } : null;
  const valid = open && ((open.kind === 'c' && idx.byId.has(open.id)) || (open.kind === 'p' && idx.projById.has(open.id)) || (open.kind === 'r' && idx.resById.has(open.id)));
  return { view, open: valid ? open : null };
}

function writeUrl({ view, open }, push) {
  const q = new URLSearchParams();
  if (view !== 'map') q.set('view', view);
  if (open) q.set(open.kind, open.id);
  const url = `/roadmap${q.toString() ? `?${q}` : ''}`;
  if (url === window.location.pathname + window.location.search) return;
  window.history[push ? 'pushState' : 'replaceState']({}, '', url);
}

const EMPTY_FILTERS = { q: '', pillars: [], priority: '', target: '', state: '', phase: '' };

export default function RoadmapRoute() {
  const progress = useProgress();
  const [loc, setLoc] = useState(readUrl);
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  useEffect(() => {
    document.title = 'Roadmap: AI Product Manager';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    const onPop = () => setLoc(readUrl());
    window.addEventListener('popstate', onPop);
    return () => { robots.remove(); window.removeEventListener('popstate', onPop); };
  }, []);

  const go = useCallback((next, push = true) => {
    setLoc((prev) => {
      const merged = { ...prev, ...next };
      writeUrl(merged, push);
      return merged;
    });
  }, []);

  const openItem = useCallback((kind, id) => go({ open: { kind, id } }), [go]);
  const close = useCallback(() => go({ open: null }), [go]);
  const ctx = useMemo(() => ({ idx, progress, openItem, filters, setFilters, go }), [progress, openItem, filters, go]);
  const { states, visible } = useMapData(idx, progress, filters);
  const canvas = loc.view === 'map' && progress.prefs.layout !== 'grid';
  const selected = loc.open?.kind === 'c' ? loc.open.id : null;

  return (
    <div className={`${s.app} ${canvas ? s.appCanvas : ''}`}>
      <a href="#roadmap-main" className="skip-link">Skip to the roadmap</a>
      <Toolbar ctx={ctx} views={VIEWS} view={loc.view} onView={(v) => go({ view: v }, false)} />
      <main id="roadmap-main" tabIndex={-1} className={canvas ? s.mainCanvas : s.main}>
        {canvas && <CanvasView ctx={ctx} selected={selected} states={states} visible={visible} currentPhase={currentPhase(idx, progress)} />}
        {loc.view === 'map' && !canvas && <MapView ctx={ctx} selected={selected} />}
        {loc.view === 'overview' && <Overview ctx={ctx} />}
        {loc.view === 'projects' && <ProjectsView ctx={ctx} />}
        {loc.view === 'resources' && <ResourcesView ctx={ctx} />}
      </main>
      <Drawer ctx={ctx} open={loc.open} onClose={close} />
    </div>
  );
}
