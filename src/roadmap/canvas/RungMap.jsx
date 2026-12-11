import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { buildLayout, dependencyEdges, SIZES } from './layout';
import { useFontsReady } from './measure';
import { nodeTypes, CanvasContext } from './nodes';
import MiniMapNav from './MiniMapNav';
import ZoomBar from './ZoomBar';
import { HelpControls, HelpRow, HelpSection, SampleCard, StateGrid } from './HelpKit';
import { recommendations } from '../logic';
import s from './Canvas.module.css';

// One rung as a map: the main map's drawing (phases on the spine, pillars branching into competencies
// and their topics), limited to the competencies this rung asks for, each showing the level it needs.
function RungHelp() {
  return (
    <>
      <HelpSection title="On the map">
        <HelpRow sample={<SampleCard bar />} name="Competency">Asked by this rung. The bar shows its five steps.</HelpRow>
        <HelpRow sample={<span className={`${s.compOpt} ${s.compNew}`}>L2→L3</span>} name="New or higher">This rung needs more than the rung below.</HelpRow>
        <HelpRow sample={<span className={s.compOpt}>L3</span>} name="Same level">As the rung below.</HelpRow>
      </HelpSection>
      <HelpSection title="States"><StateGrid /></HelpSection>
      <HelpSection title="Controls"><HelpControls rows={[[['Start'], 'Top of the rung'], [['Whole rung'], 'Every card']]} /></HelpSection>
    </>
  );
}

function RungCanvas({ ctx, ids, need, end, states, currentPhase, selected, dockSlot }) {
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
        <Panel position="top-center">
          <ZoomBar
            slot={dockSlot}
            docked={progress.prefs.zoomDock === true}
            label="Rung map view"
            help={<RungHelp />}
            items={[
              { key: 'start', label: 'Start', icon: 'start', onClick: () => toTop(400) },
              { key: 'all', label: 'Whole rung', icon: 'fit', onClick: () => rf.fitView({ padding: 0.04, duration: 500 }) },
            ]}
          />
        </Panel>
        {!narrow && <MiniMapNav nodes={layout.nodes} states={states} label="Minimap of this rung's map. Click a spot to go there." />}
      </ReactFlow>
    </CanvasContext.Provider>
  );
}

export default function RungMap(props) {
  if (!props.ids.length) {
    return <div className={s.canvasArea}><div className={s.empty}><div className={s.emptyCard}><p>Nothing new to learn here</p><p>This rung asks nothing above the rung below: it is decided by what you show at work.</p>{props.onShowAll && <button type="button" onClick={props.onShowAll}>Show everything it asks</button>}</div></div></div>;
  }
  return (
    <div className={s.canvasArea}>
      <ReactFlowProvider>
        <RungCanvas {...props} />
      </ReactFlowProvider>
    </div>
  );
}
