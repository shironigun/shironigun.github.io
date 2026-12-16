import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { buildResourceLayout } from './layout';
import { useFontsReady } from './measure';
import { nodeTypes, CanvasContext } from './nodes';
import ZoomBar from './ZoomBar';
import { HelpControls, HelpRow, HelpSection, SampleCard, SampleChip } from './HelpKit';
import s from './Canvas.module.css';

function ResourceHelp() {
  return (
    <>
      <HelpSection title="On the map">
        <HelpRow sample={<SampleCard />} name="Resource">Type, cost, publisher and how many topics it teaches.</HelpRow>
        <HelpRow sample={<SampleChip className={s.sChipComp}>AI-06</SampleChip>} name="Competency">What the resource teaches, in its pillar's colour.</HelpRow>
        <HelpRow sample={<SampleChip>Topic</SampleChip>} name="Topic">Click to see every resource that covers it.</HelpRow>
        <HelpRow sample={<span className={`${s.tTag} ${s.tag_skill}`}>Skill</span>} name="Topic type">Skill, Tool, Framework, Standard, Law or Practice.</HelpRow>
        <HelpRow sample={<span className={s.keyCheck}>✓</span>} name="Done">Topic learnt or resource completed.</HelpRow>
      </HelpSection>
      <HelpSection title="Controls"><HelpControls rows={[[['Start'], 'First resource'], [['Fit all'], 'Whole list']]} /></HelpSection>
    </>
  );
}

// Resources as a map: each resource on the spine, fanning out into the topics, skills and tools
// it teaches (grouped by competency). Clicking a topic opens it, with every resource that covers it.
function Map({ ctx, ids, groups, scope, searching, states, dockSlot }) {
  const { idx, progress, openItem } = ctx;
  const fontsV = useFontsReady();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => buildResourceLayout(idx, { ids, groups }), [idx, ids, groups, fontsV]);
  const [hover, setHover] = useState(null);
  const value = useMemo(() => ({ idx, progress, states, rel: null, visible: new Set(), filtering: false, openItem, selected: null, selectedTopic: null, setHover, onFocusNode: () => {} }),
    [idx, progress, states, openItem]);
  void hover;
  const rf = useReactFlow();
  const started = useRef(false);
  // Open readable at the first resource, and go back to it whenever the filters change the list; Fit all stays one click away.
  const toFirst = useCallback(() => {
    const first = layout.nodes.find((n) => n.type === 'resource');
    // A wide screen shows the resource with its topics to the right; a phone centres the resource card itself.
    const wide = window.innerWidth > 700;
    if (first) setTimeout(() => rf.setCenter(first.position.x + first.width / 2 + (wide ? 420 : 0), first.position.y + (wide ? 260 : first.height / 2 + 40), { zoom: wide ? 0.85 : 0.8 }), 0);
  }, [layout, rf]);
  const onInit = useCallback(() => {
    if (started.current) return;
    started.current = true;
    toFirst();
  }, [toFirst]);
  useEffect(() => { if (started.current) toFirst(); }, [toFirst]);
  if (!layout.count) {
    return <div className={s.empty}><div className={s.emptyCard}><p>No resources here yet</p><p>{searching ? 'Nothing matches with these filters.' : scope === 'focus' && !progress.focus.length ? 'Put something in your focus, or show all resources.' : 'Try fewer filters.'}</p></div></div>;
  }
  return (
    <CanvasContext.Provider value={value}>
      <ReactFlow
        nodes={layout.nodes}
        edges={layout.edges}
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
        minZoom={0.08}
        maxZoom={1.6}
        className={s.flow}
        aria-label="Resources map. Each resource fans out into the topics it teaches."
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} className={s.bg} />
        <Panel position="top-center">
          <ZoomBar
            slot={dockSlot}
            docked={progress.prefs.zoomDock === true}
            label="Resources map view"
            help={<ResourceHelp />}
            items={[
              { key: 'start', label: 'Start', icon: 'start', onClick: toFirst },
              { key: 'all', label: 'Fit all', icon: 'fit', onClick: () => rf.fitView({ padding: 0.05, duration: 400 }) },
            ]}
          />
        </Panel>
      </ReactFlow>
    </CanvasContext.Provider>
  );
}

export default function ResourceMap(props) {
  return (
    <div className={s.canvasArea}>
      <ReactFlowProvider>
        <Map {...props} />
      </ReactFlowProvider>
    </div>
  );
}
