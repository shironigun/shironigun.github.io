import { useEffect, useRef, useState } from 'react';
import { connect, disconnect, syncNow, TOKEN_URL, useSync } from './sync';
import c from './Controls.module.css';
import y from './Sync.module.css';

const ago = (iso) => {
  if (!iso) return 'not yet';
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export const SYNC_TEXT = {
  off: 'Not synced',
  idle: 'Connecting',
  saving: 'Saving to GitHub',
  synced: 'Synced to GitHub',
  offline: 'Offline, will sync later',
  error: 'Sync needs attention',
  conflict: 'Choose which copy to keep',
};

// Connect this browser to a secret gist, or manage the connection.
export default function SyncDialog({ onClose }) {
  const st = useSync();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef(null);
  const first = useRef(null);
  const returnTo = useRef(document.activeElement);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key === 'Tab' && box.current) {
        const items = [...box.current.querySelectorAll('button, input, a[href]')].filter((x) => !x.disabled);
        const a = items[0]; const z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    const back = returnTo.current;
    return () => { document.removeEventListener('keydown', onKey, true); setTimeout(() => back?.focus?.(), 0); };
  }, [onClose]);

  const onConnect = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await connect(token); setToken(''); } catch (x) { setErr(x.message || 'Could not connect.'); }
    setBusy(false);
  };

  const connected = st.state !== 'off';
  return (
    <div className={c.modalWrap}>
      <div className={c.modalScrim} onClick={onClose} aria-hidden="true" />
      <div className={`${c.modal} ${y.dialog}`} role="dialog" aria-modal="true" aria-labelledby="sync-t" ref={box}>
        <h2 id="sync-t" className={c.modalTitle}>Sync with GitHub</h2>
        {!connected ? (
          <form className={y.form} onSubmit={onConnect}>
            <ol className={y.steps}>
              <li><span className={y.num}>1</span><span><a ref={first} href={TOKEN_URL} target="_blank" rel="noopener noreferrer">Create a fine-grained token ↗</a><small>Account permissions → Gists → Read and write. Nothing else.</small></span></li>
              <li><span className={y.num}>2</span><span><label htmlFor="sync-token">Paste it here</label>
                <input id="sync-token" type="password" autoComplete="off" spellCheck="false" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" /></span></li>
            </ol>
            <p className={y.note}>The token stays in this browser. Your progress is kept in a secret gist on your account: unlisted, readable by anyone with its link.</p>
            {err && <p className={y.err} role="alert">{err}</p>}
            <div className={c.modalActions}>
              <button type="button" className={c.btnGhost} onClick={onClose}>Cancel</button>
              <button type="submit" className={c.btnPrimary} disabled={busy || !token.trim()}>{busy ? 'Connecting…' : 'Connect'}</button>
            </div>
          </form>
        ) : (
          <>
            <dl className={y.facts}>
              <div><dt>Status</dt><dd><span className={`${y.dot} ${y[`d_${st.state}`]}`} aria-hidden="true" />{SYNC_TEXT[st.state]}</dd></div>
              <div><dt>Last synced</dt><dd>{ago(st.at)}</dd></div>
              {st.login && <div><dt>Account</dt><dd>{st.login}</dd></div>}
              {st.url && <div><dt>Gist</dt><dd><a href={st.url} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a></dd></div>}
            </dl>
            {st.message && <p className={st.state === 'error' ? y.err : y.note} role="status">{st.message}</p>}
            <p className={y.note}>Changes save a few seconds after you make them, and the latest copy loads when you open the page.</p>
            <div className={c.modalActions}>
              <button type="button" className={c.btnGhost} onClick={() => { disconnect(); }}>Disconnect this browser</button>
              <button ref={first} type="button" className={c.btnPrimary} onClick={() => syncNow({ quiet: false })} disabled={st.state === 'saving'}>Sync now</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
