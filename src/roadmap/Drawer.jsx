import { useEffect, useRef } from 'react';
import { CloseIcon } from '../components/Icons';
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
      className={docked ? v.inspector : v.sheet}
      role={docked ? 'complementary' : 'dialog'}
      aria-modal={docked ? undefined : 'true'}
      aria-labelledby="detail-title"
      data-inspector
      tabIndex={-1}
    >
      <div className={v.closeBar}><button type="button" className={v.close} onClick={onClose} aria-label="Close details"><CloseIcon /></button></div>
      {open.kind === 'c' && <CompetencyDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 'p' && <ProjectDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 'r' && <ResourceDetail ctx={ctx} id={open.id} back={back} />}
      {open.kind === 't' && <TopicDetail ctx={ctx} id={open.id} back={back} />}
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
