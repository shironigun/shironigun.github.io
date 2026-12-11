import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import c from './Controls.module.css';

// Custom controls for the roadmap: no native selects, checkboxes or browser dialogs.
// Each follows the matching ARIA Authoring Practices pattern.

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={c.chev}><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
);
const Tick = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

// Select-only combobox (APG): options: [{ value, label, disabled?, hint? }]
export function Select({ label, value, options, onChange, compact, hideLabel }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const wrap = useRef(null);
  const box = useRef(null);
  const typed = useRef({ text: '', t: 0 });
  const current = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return undefined;
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    const close = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' }); }, [open, active, id]);

  const move = (to) => {
    const n = options.length;
    let i = to;
    for (let k = 0; k < n; k += 1) {
      if (!options[(i + n) % n].disabled) { setActive((i + n) % n); return; }
      i += to >= active ? 1 : -1;
    }
  };
  const choose = (o) => {
    if (o.disabled) return;
    onChange(o.value);
    setOpen(false);
    box.current?.focus();
  };
  const onKey = (e) => {
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!open) { setOpen(true); return; } move(active + (k === 'ArrowDown' ? 1 : -1)); }
    else if (k === 'Home' && open) { e.preventDefault(); move(0); }
    else if (k === 'End' && open) { e.preventDefault(); move(options.length - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (open) choose(options[active]); else setOpen(true); }
    else if (k === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (k === 'Tab' && open) { choose(options[active]); }
    else if (k.length === 1 && /\S/.test(k)) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.t < 600 ? typed.current.text : '') + k.toLowerCase(), t: now };
      const i = options.findIndex((o) => !o.disabled && String(o.label).toLowerCase().startsWith(typed.current.text));
      if (i >= 0) { if (!open) setOpen(true); setActive(i); }
    }
  };

  return (
    <div className={`${c.select} ${compact ? c.compact : ''}`} ref={wrap}>
      <span id={`${id}-l`} className={hideLabel ? 'visually-hidden' : c.label}>{label}</span>
      <div
        ref={box}
        role="combobox"
        tabIndex={0}
        className={c.selectBtn}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-lb`}
        aria-labelledby={`${id}-l`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={onKey}
      >
        <span className={c.selectValue}>{current?.label}</span>
        <Chevron />
      </div>
      {open && (
        <ul className={c.listbox} role="listbox" id={`${id}-lb`} aria-labelledby={`${id}-l`} tabIndex={-1}>
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              className={`${c.option} ${i === active ? c.optionActive : ''}`}
              onPointerEnter={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
            >
              <span className={c.optionTick}>{o.value === value && <Tick />}</span>
              <span className={c.optionText}>
                <span>{o.label}</span>
                {o.hint && <span className={c.optionHint}>{o.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, children, label, disabled = false, title }) {
  return (
    <label className={`${c.check} ${disabled ? c.checkDisabled : ''}`} title={title}>
      <input type="checkbox" className={c.nativeHidden} checked={checked} disabled={disabled} onChange={(e) => { if (!disabled) onChange(e.target.checked); }} aria-label={label} />
      <span className={c.box} aria-hidden="true"><Tick /></span>
      {children && <span className={c.checkText}>{children}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, children }) {
  return (
    <label className={c.switch}>
      <input type="checkbox" role="switch" className={c.nativeHidden} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={c.track} aria-hidden="true"><span className={c.thumb} /></span>
      <span className={c.checkText}>{children}</span>
    </label>
  );
}

// Radio group with roving tabindex and arrow keys.
export function Segmented({ label, value, options, onChange, vertical = false }) {
  const id = useId();
  const onKey = (e, i) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    onChange(options[n].value);
    document.getElementById(`${id}-${n}`)?.focus();
  };
  return (
    <div className={c.segWrap}>
      <span className={c.label} id={`${id}-l`}>{label}</span>
      <div className={`${c.segmented} ${vertical ? c.segVertical : ''}`} role="radiogroup" aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-labelledby={`${id}-l`}>
        {options.map((o, i) => (
          <button key={o.value} id={`${id}-${i}`} type="button" role="radio" aria-checked={value === o.value} tabIndex={value === o.value ? 0 : -1}
            onClick={() => onChange(o.value)} onKeyDown={(e) => onKey(e, i)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

// Confirm dialog: const confirm = useConfirm(); if (await confirm({ title, body, action, danger })) ...
// Optional: cancel (its label) and secondary (a third button that resolves 'secondary'). Escape always resolves false.
const ConfirmContext = createContext(null);
export function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null);
  const box = useRef(null);
  const cancelRef = useRef(null);
  const returnTo = useRef(null);
  const confirm = useCallback((opts) => new Promise((resolve) => { returnTo.current = document.activeElement; setReq({ ...opts, resolve }); }), []);
  const done = (val) => {
    req?.resolve(val);
    setReq(null);
    setTimeout(() => returnTo.current?.focus?.(), 0);
  };
  useEffect(() => {
    if (!req) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); return; }
      if (e.key === 'Tab' && box.current) {
        const items = box.current.querySelectorAll('button');
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  });
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {req && (
        <div className={c.modalWrap}>
          <div className={c.modalScrim} onClick={() => done(false)} aria-hidden="true" />
          <div className={c.modal} role="alertdialog" aria-modal="true" aria-labelledby="cf-t" aria-describedby="cf-b" ref={box}>
            <h2 id="cf-t" className={c.modalTitle}>{req.title}</h2>
            <p id="cf-b" className={c.modalBody}>{req.body}</p>
            <div className={c.modalActions}>
              <button type="button" ref={cancelRef} className={c.btnGhost} onClick={() => done(false)}>{req.cancel || 'Cancel'}</button>
              {req.secondary && <button type="button" className={c.btnGhost} onClick={() => done('secondary')}>{req.secondary}</button>}
              <button type="button" className={req.danger ? c.btnDanger : c.btnPrimary} onClick={() => done(true)}>{req.action || 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmContext);
