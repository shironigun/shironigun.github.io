import { useRef, useState, useCallback, useEffect } from 'react';
import styles from './Film.module.css';

// A film with the site's own controls instead of the browser's: a themed play button over the poster,
// then a bottom bar (play/pause, a cobalt seek track, times, mute, fullscreen). Nothing downloads until
// it is pressed (preload="none"). The bar adapts down to phone widths; the player respects the theme
// through the CSS variables in Film.module.css.
function fmt(t) {
  if (!Number.isFinite(t) || t < 0) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function Film({ src, poster, title, square, autoPlay }) {
  const ref = useRef(null);
  const wrapRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(false);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play(); else v.pause();
  }, []);

  // In an overlay the film opens straight into playback; the user's click to open it is the gesture
  // browsers need, so the sound plays. If the browser blocks it, the poster and play button remain.
  useEffect(() => {
    if (autoPlay) ref.current?.play?.().catch(() => {});
  }, [autoPlay]);

  const seek = (e) => {
    const v = ref.current;
    if (!v || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    v.currentTime = Math.max(0, Math.min(1, x)) * dur;
  };

  const onTrackKey = (e) => {
    const v = ref.current;
    if (!v || !dur) return;
    if (e.key === 'ArrowLeft') { v.currentTime = Math.max(0, v.currentTime - 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { v.currentTime = Math.min(dur, v.currentTime + 5); e.preventDefault(); }
  };

  const fullscreen = () => {
    const el = wrapRef.current;
    if (document.fullscreenElement) document.exitFullscreen();
    else el?.requestFullscreen?.();
  };

  const pct = dur ? (cur / dur) * 100 : 0;

  return (
    <div
      ref={wrapRef}
      className={`${styles.film}${square ? ` ${styles.square}` : ''}${started ? ` ${styles.started}` : ''}`}
    >
      <video
        ref={ref}
        className={styles.video}
        src={src}
        poster={poster}
        aria-label={title}
        playsInline
        preload="none"
        onClick={toggle}
        onPlay={() => { setPlaying(true); setStarted(true); }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDur(e.currentTarget.duration)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      />

      {!started && (
        <button type="button" className={styles.bigPlay} onClick={toggle} aria-label={`Play ${title}`}>
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        </button>
      )}

      <div className={styles.bar} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.ctrl} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing
            ? <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>}
        </button>
        <span className={styles.time}>{fmt(cur)}</span>
        <div
          className={styles.track}
          onClick={seek}
          onKeyDown={onTrackKey}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur) || 0}
          aria-valuenow={Math.round(cur)}
          tabIndex={0}
        >
          <div className={styles.fill} style={{ width: `${pct}%` }} />
        </div>
        <span className={`${styles.time} ${styles.dur}`}>{fmt(dur)}</span>
        <button type="button" className={styles.ctrl} onClick={() => { const v = ref.current; if (v) v.muted = !v.muted; }} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted
            ? <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9v6h4l5 4V5L9 9H5z" /><path d="M16 9l5 6M21 9l-5 6" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9v6h4l5 4V5L9 9H5z" /><path d="M16 8.5a4 4 0 010 7M18.5 6a7 7 0 010 12" /></svg>}
        </button>
        <button type="button" className={styles.ctrl} onClick={fullscreen} aria-label="Fullscreen">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>
    </div>
  );
}
