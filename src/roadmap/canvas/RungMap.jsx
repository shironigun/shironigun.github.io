import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, useReactFlow, useViewport } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { buildLayout, dependencyEdges, SIZES } from './layout';
import { useFontsReady } from './measure';
import { nodeTypes, CanvasContext } from './nodes';
import { recommendations } from '../logic';
import s from './Canvas.module.css';

function Zoom({ onTop }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  return (
    <div className={s.zoomBar} role="toolbar" aria-label="Rung map view">
      <button type="button" className={s.zoomIcon} onClick={() => zoomOut({ duration: 200 })} aria-label="Zoom out">−</button>
      <span className={s.zoomValue} aria-hidden="true">{Math.round(zoom * 100)}%</span>
      <button type="button" className={s.zoomIcon} onClick={() => zoomIn({ duration: 200 })} aria-label="Zoom in">+</button>
      <span className={s.zoomSep} />
      <button type="button" onClick={onTop}>Start</button>
      <button type="button" onClick={() => fitView({ padding: 0.04, duration: 500 })}>Whole rung</button>
    </div>
  );
}

// One rung as a map: the main map's drawing (phases on the spine, pillars branching into competencies
// and their topics), limited to the competencies this rung asks for, each showing the level it needs.
function RungCanvas({ ctx, ids, need, end, states, currentPhase, selected }) {
  const { idx, progress, openItem } = ctx;
  const rf = useReactFlow();
  const fontsV = useFontsReady();
  const [hover, setHover] = useState(null);
  const [narrow] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  const detail = progress.prefs.detail?.all ?? (narrow ? 0 : 1);
  const only = useMemo(() => new Set(ids), [ids]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => buildLayout(idx, { path: 'all', detail, narrow, currentPhase, only, end }), [idx, detail, narrow, currentPhase, only, end, fontsV]);
  const byId = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const nextUp = useMemo(() => recommendations(idx, progress, 10).find((r) => only.has(r.id))?.id, [idx, progress, only]);
  const focus = hover || selected;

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
    const base = layout.edges.map((e) => (rel && e.data?.comp && !rel[e.data.comp] ? { ...e, className: `${e.className} rm-faded` } : e));
    if (progress.prefs.deps === false || !focus) return base;
    return [...base, ...dependencyEdges(idx, focus).filter((e) => byId.has(e.source) && byId.has(e.target))];
  }, [layout, rel, focus, idx, byId, progress.prefs.deps]);

  const centreOn = useCallback((id, zoom) => {
    const n = byId.get(id);
    if (!n) return;
    const z = zoom ?? Math.max(rf.getZoom(), 0.9);
    rf.setCenter(n.position.x + (n.width || SIZES.comp) / 2, n.position.y + (n.height || 100) / 2, { zoom: z, duration: 400 });
  }, [byId, rf]);
  const onFocusNode = useCallback((id) => {
    const el = document.querySelector(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
    const area = el?.closest('.react-flow')?.getBoundingClientRect();
    const box = el?.getBoundingClientRect();
    if (area && box && (box.top < area.top + 48 || box.bottom > area.bottom || box.left < area.left || box.right > area.right)) centreOn(id);
  }, [centreOn]);

  const value = useMemo(() => ({ idx, progress, states, rel, visible: only, filtering: false, openItem, selected, selectedTopic: null, setHover, nextUp, currentPhase, onFocusNode, need }),
    [idx, progress, states, rel, only, openItem, selected, nextUp, currentPhase, onFocusNode, need]);

  // Open readable at the top: the first phase milestone and the branches under it; on a phone, the whole width.
  const toTop = useCallback((duration = 0) => {
    const ms = layout.nodes.find((n) => n.type === 'milestone');
    if (!ms) return;
    if (narrow) {
      const xs = layout.nodes.filter((n) => n.type !== 'tnode' && n.type !== 'tcluster');
      const minX = Math.min(...xs.map((n) => n.position.x));
      const maxX = Math.max(...xs.map((n) => n.position.x + (n.width || 0)));
      const z = Math.min(1, (window.innerWidth - 8) / (maxX - minX));
      rf.setCenter((minX + maxX) / 2, ms.position.y + (window.innerHeight * 0.35) / z, { zoom: z, duration });
    } else rf.setCenter(ms.position.x + ms.width / 2, ms.position.y + 380, { zoom: 0.85, duration });
  }, [layout, rf, narrow]);
  const started = useRef(false);
  const onInit = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setTimeout(() => toTop(0), 0);
  }, [toTop]);
  useEffect(() => { if (started.current) toTop(0); }, [ids, toTop]);

  return (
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
        disableKeyboardA11y
        onlyRenderVisibleElements
        panOnScroll
        panOnDrag
        zoomOnPinch
        zoomOnScroll={false}
        zoomActivationKeyCode={['Control', 'Meta']}
        zoomOnDoubleClick
        minZoom={0.08}
        maxZoom={1.6}
        className={s.flow}
        aria-label="Rung map. Each card is a competency this rung asks for; press Tab to move between them."
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} className={s.bg} />
        <Panel position="top-center"><Zoom onTop={() => toTop(400)} /></Panel>
      </ReactFlow>
    </CanvasContext.Provider>
  );
}

export default function RungMap(props) {
  if (!props.ids.length) {
    return <div className={s.canvasArea}><div className={s.empty}><div className={s.emptyCard}><p>Nothing new to learn here</p><p>This rung is decided by what you show at work. Show everything this rung asks to see its full map.</p></div></div></div>;
  }
  return (
    <div className={s.canvasArea}>
      <ReactFlowProvider>
        <RungCanvas {...props} />
      </ReactFlowProvider>
    </div>
  );
}
