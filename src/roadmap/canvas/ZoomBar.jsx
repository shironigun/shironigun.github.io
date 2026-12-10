import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReactFlow, useViewport } from '@xyflow/react';
import { update } from '../store';
import s from './Canvas.module.css';

// Outline icons (16 px grid) for the zoom bar: his call, an exception to the filled-icon rule elsewhere.
const P = {
  zoomIn: 'M7 2.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6zM10.5 10.5 14 14M5 7h4M7 5v4',
  zoomOut: 'M7 2.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6zM10.5 10.5 14 14M5 7h4',
  start: 'M2.5 2.5h11M8 13.5v-8M4.5 9 8 5.5 11.5 9',
  fit: 'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4',
  focus: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  phase: 'M3.5 14.5V2M3.5 2.5h9l-2 3 2 3h-9',
  side: 'M3 2.75h10a1.25 1.25 0 0 1 1.25 1.25v8A1.25 1.25 0 0 1 13 13.25H3A1.25 1.25 0 0 1 1.75 12V4A1.25 1.25 0 0 1 3 2.75zM6 2.75v10.5',
  top: 'M3 2.75h10a1.25 1.25 0 0 1 1.25 1.25v8A1.25 1.25 0 0 1 13 13.25H3A1.25 1.25 0 0 1 1.75 12V4A1.25 1.25 0 0 1 3 2.75zM1.75 6.5h12.5',
  help: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM6.1 6.1a1.9 1.9 0 1 1 2.7 1.7c-.5.25-.8.6-.8 1.1v.6',
};
export function Icon({ name }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
      {name === 'help' && <circle cx="8" cy="11.7" r="0.6" fill="currentColor" />}
    </svg>
  );
}

// The map's zoom bar. On top of the canvas it shows words; docked, it moves into the side panel's footer (slot)
// as filled icons, standing vertically when the panel is folded to its narrow strip. The choice is remembered.
// items: [{ key, label, icon, onClick, wide }], where wide items hide on small screens in the top bar.
export default function ZoomBar({ items, slot, docked, help, label = 'Map view' }) {
  const { zoomIn, zoomOut } = useReactFlow();
  const { zoom } = useViewport();
  const [helpOpen, setHelpOpen] = useState(false);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  const ref = useRef(null);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 700px)');
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (!helpOpen) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setHelpOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setHelpOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [helpOpen]);
  const setDocked = (on) => update((d) => { d.prefs.zoomDock = on; });
  const pct = <span className={s.zoomValue} aria-hidden="true">{Math.round(zoom * 100)}%</span>;
  const helpPop = helpOpen && help && <div className={`${s.popover} ${docked && slot && !narrow ? s.popoverSide : ''}`} role="dialog" aria-label="Legend and controls">{help}</div>;

  if (docked && slot && !narrow) {
    return createPortal(
      <div className={s.zoomDock} role="toolbar" aria-label={label} ref={ref}>
        <button type="button" onClick={() => zoomIn({ duration: 200 })} aria-label="Zoom in" title="Zoom in"><Icon name="zoomIn" /></button>
        {pct}
        <button type="button" onClick={() => zoomOut({ duration: 200 })} aria-label="Zoom out" title="Zoom out"><Icon name="zoomOut" /></button>
        <span className={s.zoomDockSep} />
        {items.map((it) => <button key={it.key} type="button" onClick={it.onClick} aria-label={it.label} title={it.label}><Icon name={it.icon} /></button>)}
        {help && <button type="button" aria-label="Legend and controls" title="Legend and controls" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}><Icon name="help" /></button>}
        <span className={s.zoomDockSep} />
        <button type="button" onClick={() => setDocked(false)} aria-label="Move the zoom bar back to the top" title="Move back to the top"><Icon name="top" /></button>
        {helpPop}
      </div>,
      slot,
    );
  }
  return (
    <div className={s.zoomBar} role="toolbar" aria-label={label} ref={ref}>
      <button type="button" className={s.zoomIcon} onClick={() => zoomOut({ duration: 200 })} aria-label="Zoom out">−</button>
      {pct}
      <button type="button" className={s.zoomIcon} onClick={() => zoomIn({ duration: 200 })} aria-label="Zoom in">+</button>
      <span className={s.zoomSep} />
      {items.map((it) => <button key={it.key} type="button" onClick={it.onClick} className={it.wide ? s.zoomHide : ''}>{it.label}</button>)}
      {help && <><span className={s.zoomSep} /><button type="button" className={s.zoomIcon} aria-label="Legend and controls" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>?</button></>}
      {slot && !narrow && <><span className={s.zoomSep} /><button type="button" className={s.zoomIcon} onClick={() => setDocked(true)} aria-label="Move the zoom bar to the side panel" title="Move to the side panel"><Icon name="side" /></button></>}
      {helpPop}
    </div>
  );
}
