import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Film from './Film';
import { CloseIcon, PlayIcon } from './Icons';
import styles from './WatchButton.module.css';

// A header button that opens a project's promo film in a full-screen overlay. The film plays in the
// site's own themed player (Film), on a dark scrim over the page. Escape, the close button or a click
// on the backdrop closes it; focus moves to the close button on open and returns to the trigger on close.
export default function WatchButton({ promo, className }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);

  // While the overlay is open: lock page scroll, close on Escape, and focus the close button.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      triggerRef.current?.focus();
    };
  }, [open, close]);

  const label = promo.label || 'Watch the walkthrough';
  // The button wears the product's own theme (Redline red, Beacon blue), so it reads as the project's
  // second call to action after the cobalt Live demo.
  const brand = { '--promo-accent': promo.accent, '--promo-deep': promo.deep || promo.accent };

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        className={`btn ${styles.trigger} ${className || ''}`}
        style={promo.accent ? brand : undefined}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <PlayIcon width="15" height="15" />{label}
      </button>

      {open && createPortal(
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label={promo.title}
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          <div className={styles.frame}>
            <button type="button" ref={closeRef} className={styles.close} onClick={close} aria-label="Close video">
              <CloseIcon width="22" height="22" />
            </button>
            <div className={styles.player}>
              <Film src={promo.src} poster={promo.poster} title={promo.title} autoPlay />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
