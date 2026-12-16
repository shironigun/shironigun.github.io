import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { buildLayout, dependencyEdges, SIZES } from './layout';
import { useFontsReady } from './measure';
import { nodeTypes, CanvasContext } from './nodes';
import Sidebar from './Sidebar';
import MiniMapNav from './MiniMapNav';
import ZoomBar from './ZoomBar';
import { HelpControls, HelpRow, HelpSection, SampleCard, SampleChip, SampleLine, StateGrid } from './HelpKit';
import { isFiltering } from '../Filters';
import { nextMarker } from '../tabModel';
import { update } from '../store';
import s from './Canvas.module.css';

const EMPTY = { q: '', pillars: [], priority: '', target: '', state: '', phase: '' };

// The legend and controls, shown from the zoom bar's help button.
function MapHelp() {
  return (
    <>
      <HelpSection title="On the map">
        <HelpRow sample={<SampleCard bar />} name="Competency">Click to open it. The bar shows its five steps.</HelpRow>
        <HelpRow sample={<SampleChip>Topic</SampleChip>} name="Topic">What the competency covers.</HelpRow>
        <HelpRow sample={<SampleLine />} name="Essential branch" />
        <HelpRow sample={<SampleLine className={s.lineDashed} />} name="Important or specialised" />
      </HelpSection>
      <HelpSection title="On hover">
        <HelpRow sample={<SampleLine className={s.lineNeeds} />} name="Required first" />
        <HelpRow sample={<SampleLine className={s.lineHelps} />} name="Helps first" />
        <HelpRow sample={<SampleLine className={s.lineUnlocks} />} name="Unlocks" />
      </HelpSection>
      <HelpSection title="States"><StateGrid /></HelpSection>
      <HelpSection title="Controls"><HelpControls rows={[[['/'], 'Search'], [['Tab'], 'Next card']]} /></HelpSection>
    </>
  );
}

function Canvas({ ctx, selected, selectedTopic, states, visible, currentPhase, inspectorWidth }) {
  const { idx, progress, openItem, filters, setFilters, go } = ctx;
  const rf = useReactFlow();
  const [hover, setHover] = useState(null);
  const [dockSlot, setDockSlot] = useState(null); // the side panel's footer, where the zoom bar can dock
  const [lod, setLod] = useState('near');
  const path = progress.prefs.path || 'all';
  const showDeps = progress.prefs.deps !== false;
  const filtering = isFiltering(filters);
  const focus = hover || selected;
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  // Detail level: the saved choice on any screen; by default competencies only on a phone (topics as chips in each card).
  const detail = progress.prefs.detail?.[path] ?? (narrow ? 0 : path === 'all' ? 1 : 3);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 700px)');
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  const fontsV = useFontsReady();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => buildLayout(idx, { path, detail, pillars: filters.pillars, narrow, currentPhase }), [idx, path, detail, filters.pillars, narrow, currentPhase, fontsV]);
  const byId = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  // The "next" flag: the one ready item, or every ready member of an unordered group (never one picked from it).
  const nextIds = useMemo(() => nextMarker(idx, progress), [idx, progress]);
  const nextUp = nextIds.size === 1 ? [...nextIds][0] : null; // the one place to centre on; a group has none


  const rel = useMemo(() => {
    if (!focus || !idx.byId.has(focus)) return null;
    const c = idx.byId.get(focus);
    const r = { [focus]: 'self' };
    c.prereqs.forEach((id) => { r[id] = 'needs'; });
    c.recommended.forEach((id) => { if (!r[id]) r[id] = 'helps'; });
    (idx.dependents.get(focus) || []).forEach((id) => { if (!r[id]) r[id] = 'unlocks'; });
    return r;
  }, [focus, idx]);

  const edges = useMemo(() => {
    const fade = (e) => (rel && e.data?.comp && !rel[e.data.comp]) || (filtering && e.data?.comp && !visible.has(e.data.comp));
    const base = layout.edges.map((e) => (fade(e) ? { ...e, className: `${e.className} rm-faded` } : e));
    if (!showDeps || !focus) return base;
    return [...base, ...dependencyEdges(idx, focus).filter((e) => byId.has(e.source) && byId.has(e.target))];
  }, [layout, rel, filtering, visible, showDeps, focus, idx, byId]);

  // Centre a node in the visible part of the canvas: left of the inspector when it is docked.
  const centreOn = useCallback((id, zoom) => {
    const n = byId.get(id);
    if (!n) return;
    const z = zoom ?? Math.max(rf.getZoom(), 0.9);
    const shift = inspectorWidth ? inspectorWidth / 2 / z : 0;
    rf.setCenter(n.position.x + (n.width || SIZES.comp) / 2 + shift, n.position.y + (n.height || 100) / 2, { zoom: z, duration: 400 });
  }, [byId, rf, inspectorWidth]);

  // Frame a competency block: the card plus its topics and sub-topic boxes, as large as fits.
  const fitBlock = useCallback((id, duration = 400) => {
    const ids = layout.nodes.filter((n) => n.id === id || n.data?.comp === id).map((n) => ({ id: n.id }));
    if (ids.length) rf.fitView({ nodes: ids, padding: 0.12, maxZoom: 0.95, minZoom: 0.35, duration });
  }, [layout, rf]);

  // Keyboard focus moved to a card: bring it into view if it is outside the visible area.
  const onFocusNode = useCallback((id) => {
    const el = document.querySelector(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
    const area = el?.closest('.react-flow')?.getBoundingClientRect();
    const box = el?.getBoundingClientRect();
    if (area && box && (box.top < area.top + 48 || box.bottom > area.bottom || box.left < area.left || box.right > area.right)) centreOn(id);
  }, [centreOn]);

  const value = useMemo(() => ({ idx, progress, states, rel, visible, filtering, openItem, selected, selectedTopic, setHover, nextIds, currentPhase, onFocusNode, go }),
    [idx, progress, states, rel, visible, filtering, openItem, selected, selectedTopic, nextIds, currentPhase, onFocusNode, go]);

  const fitPhase = useCallback((id, duration = 500) => {
    const b = layout.phaseBounds[id];
    if (b) rf.fitBounds({ ...b, y: b.y - 60, height: Math.min(b.height, 900) + 60 }, { padding: 0.04, duration });
  }, [layout, rf]);
  const fitAll = useCallback(() => rf.fitView({ padding: 0.04, duration: 500 }), [rf]);
  const fitFocus = useCallback(() => {
    const ids = progress.focus.length ? progress.focus : nextUp ? [nextUp] : [];
    if (ids.length === 1) centreOn(ids[0], 0.95);
    else if (ids.length) rf.fitView({ nodes: ids.map((id) => ({ id })), padding: 0.3, maxZoom: 1, duration: 500 });
    else fitPhase(currentPhase);
  }, [progress.focus, nextUp, centreOn, rf, fitPhase, currentPhase]);

  // First view: readable, at the top of the phase you are in.
  const started = useRef(false);
  const onInit = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setTimeout(() => {
      if (selected) { setTimeout(() => fitBlock(selected, 0), 80); return; }
      const target = nextUp && byId.has(nextUp) ? nextUp : layout.nodes.find((n) => n.type === 'comp')?.id;
      if (target && !narrow) { fitBlock(target, 0); return; }
      const ms = byId.get(`ms-${currentPhase}`);
      if (narrow) {
        // Like roadmap.sh on a phone: the whole width of the map on screen, pinch to zoom in.
        const first = byId.get(target) || layout.nodes.find((n) => n.type === 'comp');
        const xs = layout.nodes.filter((n) => n.type !== 'tnode' && n.type !== 'tcluster');
        const minX = Math.min(...xs.map((n) => n.position.x));
        const maxX = Math.max(...xs.map((n) => n.position.x + (n.width || 0)));
        const z = Math.min(1, (window.innerWidth - 8) / (maxX - minX));
        if (first) rf.setCenter((minX + maxX) / 2, first.position.y + (window.innerHeight * 0.3) / z, { zoom: z });
      } else if (ms) rf.setCenter(ms.position.x + ms.width / 2, ms.position.y + 380, { zoom: 0.92 });
    }, 0);
  }, [selected, fitBlock, nextUp, byId, currentPhase, rf, narrow, layout]);

  useEffect(() => {
    if (!selectedTopic || !started.current || !byId.has(selectedTopic)) return undefined;
    const t = setTimeout(() => centreOn(selectedTopic), 80);
    return () => clearTimeout(t);
  }, [selectedTopic, centreOn, byId]);

  useEffect(() => {
    if (!selected || !started.current) return undefined;
    const t = setTimeout(() => fitBlock(selected), 80); // after the docked inspector has resized the canvas
    return () => clearTimeout(t);
  }, [selected, fitBlock]);

  const onMove = useCallback((_, vp) => {
    const next = narrow ? 'near' : vp.zoom < 0.5 ? 'far' : vp.zoom < 0.75 ? 'mid' : 'near';
    setLod((cur) => (cur === next ? cur : next));
  }, [narrow]);

  const matches = filtering ? [...visible].filter((id) => byId.has(id)).length : null;

  return (
    <div className={s.workspace}>
      <Sidebar dockRef={setDockSlot} ctx={ctx} states={states} visible={visible} onPhase={fitPhase} onFly={(id) => centreOn(id, 0.95)} currentPhase={currentPhase} path={path} detail={detail} />
      <div className={`${s.canvasArea} ${lod === 'far' ? s.lodFar : lod === 'mid' ? s.lodMid : ''}`}>
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <defs>
            <marker id="rm-arrow-ink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className={s.arrowInk} /></marker>
            <marker id="rm-arrow-cobalt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className={s.arrowCobalt} /></marker>
          </defs>
        </svg>
        <CanvasContext.Provider value={value}>
          <ReactFlow
            nodes={layout.nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onInit={onInit}
            onMove={onMove}
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            disableKeyboardA11y
            onlyRenderVisibleElements
            panOnScroll
            panOnDrag
            zoomOnPinch
            zoomOnScroll={false}
            zoomActivationKeyCode={['Control', 'Meta']}
            zoomOnDoubleClick
            minZoom={0.1}
            maxZoom={1.6}
            className={s.flow}
            aria-label="Roadmap map. Each card is a competency; press Tab to move between them."
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1} className={s.bg} />
            {!narrow && (
              <MiniMapNav nodes={layout.nodes} states={states} label="Minimap of the whole roadmap. Click a spot to go there." />
            )}
            <Panel position="top-center">
              <ZoomBar
                slot={dockSlot}
                docked={progress.prefs.zoomDock === true}
                label="Canvas view"
                help={<MapHelp />}
                items={[
                  { key: 'focus', label: 'My focus', icon: 'focus', onClick: fitFocus },
                  { key: 'phase', label: 'Current phase', icon: 'phase', onClick: () => fitPhase(currentPhase), wide: true },
                  { key: 'all', label: 'Whole roadmap', icon: 'fit', onClick: fitAll, wide: true },
                ]}
              />
            </Panel>
          </ReactFlow>
        </CanvasContext.Provider>
        {matches === 0 && (
          <div className={s.empty}>
            <div className={s.emptyCard}>
              <p>No competencies match these filters</p>
              <p>Try fewer filters, or clear them to see the whole roadmap.</p>
              <button type="button" onClick={() => setFilters(EMPTY)}>Clear filters</button>
            </div>
          </div>
        )}
        {!progress.prefs.helpSeen && (
          <div className={s.coach} role="note">
            <span>Scroll to move, Ctrl and scroll or pinch to zoom, drag to pan. Hover a card to see what it needs and unlocks. The ? button keeps this help.</span>
            <button type="button" onClick={() => update((d) => { d.prefs.helpSeen = true; })}>Got it</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CanvasView(props) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
