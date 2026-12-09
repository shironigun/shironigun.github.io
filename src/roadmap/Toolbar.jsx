import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../lib/theme';
import { SunIcon, MoonIcon } from '../components/Icons';
import { pillarProgress } from './logic';
import { exportProgress, importProgress, resetProgress } from './store';
import s from './Roadmap.module.css';

export default function Toolbar({ ctx, views, view, onView }) {
  const { idx, progress } = ctx;
  const [theme, toggle] = useTheme();
  const [msg, setMsg] = useState('');
  const [menu, setMenu] = useState(false);
  const fileRef = useRef(null);
  const menuRef = useRef(null);
  const all = pillarProgress(idx, progress);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [menu]);

  useEffect(() => {
    if (!msg) return undefined;
    const t = setTimeout(() => setMsg(''), 5000);
    return () => clearTimeout(t);
  }, [msg]);

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Replace the progress saved in this browser with this file? Export first if you want a backup.')) return;
    try { setMsg(`Imported progress for ${await importProgress(file)} competencies.`); } catch (err) { setMsg(err.message); }
  };

  return (
    <header className={s.topbar}>
      <div className={s.brandBlock}>
        <span className={s.logo} aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 3v18M12 7H6M12 12h6M12 17H7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </span>
        <div>
          <h1 className={s.title}>{idx.meta.destination} roadmap</h1>
          <p className={s.kicker}>v{idx.meta.version} · four pillars · {idx.competencies.length} competencies</p>
        </div>
      </div>

      <nav className={s.viewNav} aria-label="Roadmap views">
        {views.map((v) => (
          <button key={v.id} type="button" aria-current={view === v.id ? 'page' : undefined} className={s.viewBtn} onClick={() => onView(v.id)}>
            {v.name}
          </button>
        ))}
      </nav>

      <div className={s.topActions}>
        <div className={s.miniProgress} title={`${all.demonstrated} of ${all.total} competencies demonstrated`}>
          <span className={s.miniRing} style={{ '--pct': `${all.pct * 360}deg` }} aria-hidden="true" />
          <span className={s.miniText}><strong>{all.demonstrated}</strong>/{all.total}<span className={s.miniLabel}> demonstrated</span></span>
        </div>
        <div className={s.menuWrap} ref={menuRef}>
          <button type="button" className={s.iconBtn} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <span className={s.keep}>Progress file</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
          {menu && (
            <div className={s.menu} role="menu">
              <p className={s.menuNote}>Your progress is saved only in this browser.</p>
              <button type="button" role="menuitem" onClick={() => { exportProgress(); setMenu(false); setMsg('Progress exported.'); }}>Export progress as a file</button>
              <button type="button" role="menuitem" onClick={() => { setMenu(false); fileRef.current?.click(); }}>Import progress from a file</button>
              <button type="button" role="menuitem" className={s.danger} onClick={() => { setMenu(false); if (window.confirm('Clear all progress saved in this browser? This cannot be undone unless you exported a copy.')) { resetProgress(); setMsg('Progress cleared.'); } }}>Clear progress</button>
            </div>
          )}
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        </div>
        <button type="button" className={s.iconBtn} onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
      {msg && <p className={s.toast} role="status">{msg}</p>}
    </header>
  );
}
