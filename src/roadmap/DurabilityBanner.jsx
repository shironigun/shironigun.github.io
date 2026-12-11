import { durabilityBanner, retrySave, useDurability } from './store';
import v from './Views.module.css';

// Shown only when this browser could not save (storage full or blocked). It says plainly where the latest changes
// stand, and offers to try again. Saving is also retried by itself on every later change.
export default function DurabilityBanner() {
  const d = useDurability();
  const text = durabilityBanner(d);
  if (!text) return null;
  return (
    <div className={v.banner} role="alert">
      <p><strong>{text}</strong></p>
      <button type="button" className={v.btnPrimary} onClick={() => retrySave()}>Try saving again</button>
    </div>
  );
}
