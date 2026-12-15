import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MiniMap, Panel, useReactFlow } from '@xyflow/react';
import s from './Canvas.module.css';

const LAYER_FILL = { 1: '#5B6577', 2: '#2446DB', 3: '#0F766E', 4: '#B45309', none: '#4A5263' }; // the layer-run hubs
const WIDTH = 120; // the same narrow width on every map and screen

// Height when open: the map's own proportions at WIDTH, from the layout itself (the store can be empty on the
// first render), never taller than the canvas leaves room for.
function useHeight(nodes) {
  const [room, setRoom] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setRoom(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return useMemo(() => {
    let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
    for (const n of nodes) {
      x0 = Math.min(x0, n.position.x); x1 = Math.max(x1, n.position.x + (n.width || 0));
      y0 = Math.min(y0, n.position.y); y1 = Math.max(y1, n.position.y + (n.height || 0));
    }
    const ratio = nodes.length ? (x1 - x0) / Math.max(1, y1 - y0) : 1; // width / height
    return Math.round(Math.max(80, Math.min(Math.max(160, Math.min(560, room - 300)), WIDTH / ratio)));
  }, [nodes, room]);
}

// The minimap as a way to move around, folded into a small icon button until you need it: hovering or focusing it
// opens it; on a touch screen, tap the icon to open it and tap elsewhere to fold it. Click anywhere on it, or a card in it, and the
// map centres there, at a readable zoom if you were zoomed far out; dragging its frame pans.
export default function MiniMapNav({ nodes, states, label }) {
  const rf = useReactFlow();
  const height = useHeight(nodes);
  const [open, setOpen] = useState(false);
  const shut = useRef(null);
  const show = () => { clearTimeout(shut.current); setOpen(true); };
  const hide = () => { clearTimeout(shut.current); shut.current = setTimeout(() => setOpen(false), 250); };
  useEffect(() => () => clearTimeout(shut.current), []);
  const expanded = open;

  const goTo = useCallback((x, y) => rf.setCenter(x, y, { zoom: Math.max(rf.getZoom(), 0.75), duration: 450 }), [rf]);
  const onClick = useCallback((_, pos) => goTo(pos.x, pos.y), [goTo]);
  const onNodeClick = useCallback((_, n) => goTo(n.position.x + (n.width || 0) / 2, n.position.y + (n.height || 0) / 2), [goTo]);

  return (
    <Panel
      position="bottom-right"
      className={`${s.mmDock} ${expanded ? s.mmOpen : ''}`}
      style={{ width: expanded ? WIDTH : 40, height: expanded ? height : 40 }}
      title={expanded ? undefined : 'Minimap'}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide(); }}
    >
      <button
        type="button"
        className={s.mmTab}
        aria-expanded={expanded}
        aria-label="Minimap"
        onClick={show}
      >
        <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M1 3.2 5.3 1.5v11.3L1 14.5zM6.5 1.5l3.8 1.7v11.3l-3.8-1.7zM11.5 3.2l3.5-1.7v11.3l-3.5 1.7z" /></svg>
      </button>
      <MiniMap
        pannable
        zoomable
        onClick={onClick}
        onNodeClick={onNodeClick}
        className={s.minimap}
        style={{ width: WIDTH, height }}
        offsetScale={2}
        nodeBorderRadius={6}
        nodeColor={(n) => (n.type === 'comp' ? (states[n.id] === 'done' ? '#15803D' : '#8E939C') : n.type === 'topic' ? LAYER_FILL[n.data.layer ?? 'none'] : n.type === 'project' ? '#2446DB' : n.type === 'tnode' ? '#CFCFC8' : '#14161B')}
        maskColor="rgba(120, 124, 132, 0.18)"
        ariaLabel={label}
      />
    </Panel>
  );
}
