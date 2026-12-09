import { useEffect, useRef } from 'react';
import { CloseIcon } from '../components/Icons';
import CompetencyDetail from './CompetencyDetail';
import ProjectDetail from './ProjectDetail';
import ResourceDetail from './ResourceDetail';
import s from './Roadmap.module.css';

export default function Drawer({ ctx, open, onClose }) {
  const panel = useRef(null);
  const returnTo = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    if (!returnTo.current) returnTo.current = document.activeElement;
    panel.current?.focus();
    panel.current?.scrollTo({ top: 0 });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      if (e.key === 'Tab' && panel.current) {
        const items = panel.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add(s.noScroll);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove(s.noScroll);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open && returnTo.current) {
      returnTo.current.focus?.();
      returnTo.current = null;
    }
  }, [open]);

  if (!open) return null;
  return (
    <div className={s.drawerWrap}>
      <div className={s.scrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="detail-title" tabIndex={-1}>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close details">
          <CloseIcon />
        </button>
        {open.kind === 'c' && <CompetencyDetail ctx={ctx} id={open.id} />}
        {open.kind === 'p' && <ProjectDetail ctx={ctx} id={open.id} />}
        {open.kind === 'r' && <ResourceDetail ctx={ctx} id={open.id} />}
      </div>
    </div>
  );
}
