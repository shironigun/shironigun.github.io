import { useEffect, useRef, useState } from 'react';
import { CloseIcon } from '../components/Icons';
import ChallengeDetail from './ChallengeDetail';
import CompetencyDetail from './CompetencyDetail';
import ProjectDetail from './ProjectDetail';
import ResourceDetail from './ResourceDetail';
import TopicDetail from './TopicDetail';
import { dismissToast, undo, useToast } from './store';
import v from './Views.module.css';

// The inspector. On wide screens it docks beside the content and stays non-modal, so the map
// and its dependency lines stay visible. On narrow screens it is a modal sheet with a focus trap.
export default function Drawer({ ctx, open, onClose, docked, back }) {
  const panel = useRef(null);
  const returnTo = useRef(null);
  // A project in the pop-up panel can widen to the full screen; the choice holds while the app is open.
  const [expanded, setExpanded] = useState(false);
  const canExpand = !docked && open?.kind === 'p';
  const full = canExpand && expanded;

  useEffect(() => {
    if (!open) return undefined;
    if (!returnTo.current) returnTo.current = document.activeElement;
    panel.current?.scrollTo({ top: 0 });
    if (!docked) panel.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        const t = e.target;
        if (t.closest?.('[role="listbox"], [role="dialog"][aria-modal="true"]:not([data-inspector])')) return;
        e.preventDefault();
        onClose();
      }
      if (!docked && e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, summary, [tabindex="0"]')];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (!panel.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    if (!docked) document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose, docked]);

  useEffect(() => {
    if (!open && returnTo.current) {
      returnTo.current.focus?.();
      returnTo.current = null;
    }
  }, [open]);

  if (!open) return null;
  const body = (
    <div
      ref={panel}
      className={docked ? v.inspector : `${v.sheet} ${full ? v.sheetFull : ''}`}
      role={docked ? 'complementary' : 'dialog'}
      aria-modal={docked ? undefined : 'true'}
      aria-labelledby="detail-title"
      data-inspector
      tabIndex={-1}
    >
      <div className={v.closeBar}>
        {canExpand && (
          <button type="button" className={`${v.close} ${v.expand}`} onClick={() => setExpanded((x) => !x)} aria-pressed={full} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen' : 'Full screen'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {full ? <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" /> : <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />}
            </svg>
          </button>
        )}
        <button type="button" className={v.close} onClick={onClose} aria-label="Close details"><CloseIcon /></button>
      </div>
      {open.kind === 'c' && <CompetencyDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 'p' && <ProjectDetail ctx={ctx} id={open.id} back={back} expanded={full} />}
      {open.kind === 'r' && <ResourceDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 't' && <TopicDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 'h' && <ChallengeDetail ctx={ctx} id={open.id} back={back} />}
    </div>
  );
  if (docked) return body;
  return (
    <div className={v.sheetWrap}>
      <div className={v.scrim} onClick={onClose} aria-hidden="true" />
      {body}
    </div>
  );
}

export function ToastHost() {
  const t = useToast();
  return (
    <div className={v.toastRegion} role="status" aria-live="polite" aria-atomic="true">
      {t && (
        <div className={v.toast} key={t.id}>
          <span>{t.text}</span>
          {t.canUndo && <button type="button" onClick={() => { undo(); }}>Undo</button>}
          <button type="button" className={v.toastClose} aria-label="Dismiss" onClick={dismissToast}>×</button>
        </div>
      )}
    </div>
  );
}
