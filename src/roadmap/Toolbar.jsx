import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../lib/theme';
import { SunIcon, MoonIcon } from '../components/Icons';
import { backupState, pillarProgress } from './logic';
import { SIZE_WARN_BYTES, applyBackup, backupUnitsWarning, exportProgress, readBackup, resetProgress, showToast, storedSize, useProgress } from './store';
import { useConfirm } from './controls';
import { setConflictResolver, useSync } from './sync';
import SyncDialog, { SYNC_TEXT } from './SyncDialog';
import v from './Views.module.css';
import y from './Sync.module.css';

const ICONS = {
  today: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" />,
  map: <path d="M12 3v18M12 7H6M12 12h6M12 17H7" />,
  ladder: <path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10" />,
  projects: <path d="M12 3l3 3-3 3-3-3zM12 15l3 3-3 3-3-3zM12 9v6" />,
  resources: <path d="M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6" />,
};

export function ViewIcon({ id }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg>;
}

// The restore line for a backup with no unit ticks. It reads the count from the live state while the dialog is open, so it is
// what Restore will clear at the moment he confirms (B8-6).
function UnitsNote({ s }) {
  useProgress();
  const t = backupUnitsWarning(s);
  return t ? <><br />{t}</> : null;
}

export default function Toolbar({ ctx, views, view, onView, onSearch, onHelp }) {
  const { idx, progress } = ctx;
  const [theme, toggle] = useTheme();
  const [menu, setMenu] = useState(false);
  const fileRef = useRef(null);
  const menuRef = useRef(null);
  const btnRef = useRef(null);
  const confirm = useConfirm();
  const all = pillarProgress(idx, progress);
  const sync = useSync();
  const syncOn = sync.state !== 'off';
  const [syncOpen, setSyncOpen] = useState(false);
  // With sync working, the gist is the backup: no export nag.
  const backup0 = backupState(progress);
  const backup = syncOn && sync.state !== 'error' ? { ...backup0, level: 'ok' } : backup0;

  // When this browser and the gist both changed, ask which copy to keep. Escape decides later and overwrites nothing.
  useEffect(() => {
    setConflictResolver(async ({ local, remote }) => {
      const when = (x) => (x ? new Date(x).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'unknown');
      const a = pillarProgress(idx, local).demonstrated;
      const b = pillarProgress(idx, remote).demonstrated;
      const n = (x) => (x.sessions || []).length;
      const body = (<>This browser and GitHub both changed since they last synced.<br />This browser: {a} demonstrated, {n(local)} sessions, last change {when(local.updated)}.<br />GitHub: {b} demonstrated, {n(remote)} sessions, last change {when(remote.updated)}.<br />Using GitHub's copy can be undone straight after. Keeping this browser's replaces the copy on GitHub.</>);
      const ans = await confirm({ title: 'Which copy do you want to keep?', body, action: 'Use GitHub\'s copy', secondary: 'Keep this browser\'s', cancel: 'Decide later' });
      return ans === true ? 'remote' : ans === 'secondary' ? 'local' : null;
    });
    return () => setConflictResolver(null);
  }, [idx, confirm]);

  useEffect(() => {
    if (!menu) return undefined;
    menuRef.current?.querySelector('[role="menuitem"]')?.focus();
    const close = (e) => { if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);

  const closeMenu = () => { setMenu(false); btnRef.current?.focus(); };
  const onMenuKey = (e) => {
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(); }
  };

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { next, summary } = await readBackup(file);
      const when = summary.exported ? new Date(summary.exported).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an unknown date';
      const s = summary;
      const body = (
        <>
          Backup from {when}: {s.items} competencies touched, {s.sessions} sessions.
          <br />Demonstrated: {s.recorded} recorded, {s.counting} counting now{s.waiting ? `; ${s.waiting} done, waiting on prerequisites` : ''}.
          {s.projectsRecorded > 0 && <><br />Projects delivered: {s.projectsRecorded} recorded, {s.projectsCounting} counting now{s.projectsWaiting ? `; ${s.projectsWaiting} waiting on prerequisites` : ''}.</>}
          {s.challengeNotes.length > 0 && <><br />Practice challenges: {s.challengeNotes.join('; ')}.</>}
          {s.notes.length > 0 && <><br />Not restored as they were: {s.notes.join('; ')}.</>}
          <UnitsNote s={s} />
          <br />It replaces what is saved in this browser now. You can undo straight after.
        </>
      );
      if (await confirm({ title: 'Restore this backup?', body, action: 'Restore backup', danger: true })) {
        applyBackup(next);
        showToast('Backup restored.', true);
      }
    } catch (err) {
      showToast(err.message);
    }
  };

  const backupText = backup.days === null ? (backup.level === 'none' ? 'No backup yet' : 'Not backed up') : backup.days === 0 ? 'Backed up today' : `Backed up ${backup.days} d ago`;

  return (
    <header className={v.topbar}>
      <div className={v.brand}>
        <span className={v.logo} aria-hidden="true"><ViewIcon id="map" /></span>
        <h1 className={v.brandTitle}><span className={v.brandLong}>AI Product Leadership roadmap</span><span className={v.brandShort} aria-hidden="true">Roadmap</span></h1>
      </div>

      <nav className={v.viewNav} aria-label="Roadmap views">
        {views.map((x) => (
          <button key={x.id} type="button" aria-current={view === x.id ? 'page' : undefined} className={v.viewBtn} onClick={() => onView(x.id)}>
            <ViewIcon id={x.id} /><span>{x.name}</span>
          </button>
        ))}
      </nav>

      <div className={v.topActions}>
        <button type="button" className={v.searchTop} onClick={onSearch} aria-label="Search (press / or Ctrl K)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <span className={v.searchHint}>Search</span><kbd className={v.kbd} aria-hidden="true">/</kbd>
        </button>
        <span className={v.miniStat} title={`${all.demonstrated} of ${all.total} competencies demonstrated${all.held ? `; ${all.held} done, waiting on prerequisites` : ''}`}>
          <span className={v.miniRing} style={{ '--pct': `${(all.demonstrated / all.total) * 360}deg` }} aria-hidden="true" />
          <span>{all.demonstrated}/{all.total}</span>
        </span>
        <button type="button" className={`${v.iconBtn} ${y.cloud} ${['error', 'conflict', 'offline'].includes(sync.state) ? v.iconWarn : ''}`} onClick={() => setSyncOpen(true)}
          aria-label={syncOn ? `Sync: ${SYNC_TEXT[sync.state]}` : 'Sync with GitHub'} title={syncOn ? SYNC_TEXT[sync.state] : 'Sync with GitHub'}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 18h10.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.4 9.1 4.5 4.5 0 0 0 7 18z" /></svg>
          {syncOn && <span className={`${y.cloudBadge} ${y[`b_${sync.state}`]}`} aria-hidden="true" />}
        </button>
        {syncOpen && <SyncDialog onClose={() => setSyncOpen(false)} />}
        <div className={v.menuWrap}>
          <button ref={btnRef} type="button" className={`${v.iconBtn} ${backup.level === 'warn' ? v.iconWarn : ''}`} aria-haspopup="menu" aria-expanded={menu} aria-controls="backup-menu"
            aria-label={`Backup. ${backupText}`} title={`Backup: ${backupText}`} onClick={() => setMenu(!menu)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
          </button>
          {menu && (
            <div className={v.menu} role="menu" id="backup-menu" aria-label="Backup" ref={menuRef} onKeyDown={onMenuKey}>
              <p className={v.menuNote}>{syncOn ? 'Synced to a secret gist on GitHub. A file backup is still yours to keep.' : `Progress is saved only in this browser. ${backup.changed ? 'You have changes since your last backup.' : ''}`}</p>
              <p className={v.menuNote}>{(() => { const b = storedSize(); return `Stored here: about ${b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`}.${b >= SIZE_WARN_BYTES ? ' This browser limits storage to about 5 MB: export a backup soon. Nothing is ever removed automatically.' : ''}`; })()}</p>
              <button type="button" role="menuitem" tabIndex={-1} onClick={() => { closeMenu(); setSyncOpen(true); }}>{syncOn ? 'Sync settings…' : 'Sync with GitHub…'}</button>
              <button type="button" role="menuitem" tabIndex={-1} onClick={() => { exportProgress(); closeMenu(); }}>Export backup</button>
              <button type="button" role="menuitem" tabIndex={-1} onClick={() => { closeMenu(); fileRef.current?.click(); }}>Restore from backup…</button>
              <button type="button" role="menuitem" tabIndex={-1} className={v.danger} onClick={async () => { closeMenu(); if (await confirm({ title: 'Clear all progress?', body: 'Everything saved in this browser will be removed. You can undo straight after, but export a backup first if you might need it later.', action: 'Clear progress', danger: true })) { resetProgress(); showToast('Progress cleared.', true); } }}>Clear all progress</button>
            </div>
          )}
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        </div>
        <button type="button" className={v.iconBtn} onClick={onHelp} aria-label="How this roadmap works">?</button>
        <button type="button" className={v.iconBtn} onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  );
}
