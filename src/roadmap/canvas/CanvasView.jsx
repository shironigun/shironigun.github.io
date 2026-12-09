import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, MiniMap, Panel, useReactFlow, useViewport } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { buildLayout, dependencyEdges, SIZES } from './layout';
import { nodeTypes, CanvasContext } from './nodes';
import Sidebar from './Sidebar';
import { isFiltering } from '../Filters';

import s from './Canvas.module.css';

const PILLAR_COLOR = { SF: 'var(--c-personal)', PM: 'var(--c-product)', AI: 'var(--c-ai)', EV: 'var(--c-quality)', GV: 'var(--c-gov)' };

function ZoomControls({ onFitAll, onFitPhase }) {
  const { zoomIn, zoomOut } = useReactFlow();
  const { zoom } = useViewport();
  return (
    <div className={s.zoomBar} role="group" aria-label="Zoom">
      <button type="button" onClick={() => zoomOut({ duration: 200 })} aria-label="Zoom out">−</button>
      <span className={s.zoomValue} aria-live="polite">{Math.round(zoom * 100)}%</span>
      <button type="button" onClick={() => zoomIn({ duration: 200 })} aria-label="Zoom in">+</button>
      <span className={s.zoomSep} />
      <button type="button" onClick={onFitPhase} className={s.zoomText}>Current phase</button>
      <button type="button" onClick={onFitAll} className={s.zoomText}>Whole roadmap</button>
    </div>
  );
}

function Canvas({ ctx, selected, states, visible, currentPhase }) {
  const { idx, progress, openItem, filters } = ctx;
  const rf = useReactFlow();
  const [hover, setHover] = useState(null);
  const showTopics = progress.prefs.topics !== false;
  const showDeps = progress.prefs.deps !== false;
  const filtering = isFiltering(filters);
  const focus = hover || selected;

  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 700px)');
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const layout = useMemo(() => buildLayout(idx, { showTopics, pillars: filters.pillars, narrow }), [idx, showTopics, filters.pillars, narrow]);

  const rel = useMemo(() => {
    if (!focus || !idx.byId.has(focus)) return null;
    const c = idx.byId.get(focus);
    const r = { [focus]: 'self' };
    c.prereqs.forEach((id) => { r[id] = 'needs'; });
    c.recommended.forEach((id) => { if (!r[id]) r[id] = 'helps'; });
    (idx.dependents.get(focus) || []).forEach((id) => { if (!r[id]) r[id] = 'unlocks'; });
    return r;
  }, [focus, idx]);

  const present = useMemo(() => new Set(layout.nodes.map((n) => n.id)), [layout]);
  const edges = useMemo(() => {
    const dimBranch = (e) => (rel && e.data?.comp && !rel[e.data.comp]) || (filtering && e.data?.comp && !visible.has(e.data.comp));
    const base = layout.edges.map((e) => (dimBranch(e) ? { ...e, className: `${e.className} rm-faded` } : e));
    if (!showDeps || !focus) return base;
    return [...base, ...dependencyEdges(idx, focus).filter((e) => present.has(e.source) && present.has(e.target))];
  }, [layout, rel, filtering, visible, showDeps, focus, idx, present]);

  const value = useMemo(() => ({ idx, progress, states, rel, visible, filtering, openItem, showTopics, selected, setHover }),
    [idx, progress, states, rel, visible, filtering, openItem, showTopics, selected]);

  const fitPhase = useCallback((id, duration = 500) => {
    const b = layout.phaseBounds[id];
    if (b) rf.fitBounds({ ...b, y: b.y - 90, height: Math.min(b.height, 1300) + 90 }, { padding: 0.04, duration });
  }, [layout, rf]);
  const fitAll = useCallback(() => rf.fitView({ padding: 0.04, duration: 500 }), [rf]);

  // First view: the start of the phase you are in, readable without zooming.
  const started = useRef(false);
  const onInit = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setTimeout(() => { if (!selected) fitPhase(currentPhase, 0); }, 0);
  }, [fitPhase, currentPhase, selected]);

  // Opening a competency from a link or the side panel brings it into view.
  useEffect(() => {
    if (!selected) return;
    const n = layout.nodes.find((x) => x.id === selected);
    if (n) rf.setCenter(n.position.x + SIZES.comp / 2 + (narrow ? 0 : 200), n.position.y + n.height / 2, { zoom: Math.max(rf.getZoom(), 0.85), duration: 450 });
  }, [selected, layout, rf, narrow]);

  const findMatches = useCallback(() => {
    const ids = [...visible].filter((id) => present.has(id));
    if (ids.length) rf.fitView({ nodes: ids.map((id) => ({ id })), padding: 0.15, maxZoom: 1.1, duration: 500 });
  }, [visible, present, rf]);

  return (
    <div className={s.workspace}>
      <Sidebar ctx={ctx} states={states} visible={visible} onPhase={fitPhase} onFind={findMatches} currentPhase={currentPhase} />
      <div className={s.canvasArea}>
        <CanvasContext.Provider value={value}>
          <ReactFlow
            nodes={layout.nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onInit={onInit}
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            panOnScroll
            panOnDrag
            zoomOnPinch
            zoomOnScroll={false}
            zoomActivationKeyCode={['Control', 'Meta']}
            zoomOnDoubleClick
            minZoom={0.12}
            maxZoom={1.6}
            className={s.flow}
            aria-label="Roadmap canvas"
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} className={s.bg} />
            <MiniMap
              pannable
              zoomable
              className={s.minimap}
              nodeBorderRadius={6}
              nodeColor={(n) => (n.type === 'comp' ? (states[n.id] === 'done' ? 'var(--ok)' : PILLAR_COLOR[idx.byId.get(n.id)?.pillar] || 'var(--quiet)') : n.type === 'topic' ? PILLAR_COLOR[n.data.pillar] : 'var(--night)')}
              maskColor="color-mix(in srgb, var(--paper) 70%, transparent)"
              ariaLabel="Minimap"
            />
            <Panel position="top-center">
              <ZoomControls onFitAll={fitAll} onFitPhase={() => fitPhase(currentPhase)} />
            </Panel>
            <Panel position="bottom-left" className={s.helpPanel}>
              Scroll to move · Ctrl + scroll or pinch to zoom · Drag to pan · Double-click to zoom in
            </Panel>
          </ReactFlow>
        </CanvasContext.Provider>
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


