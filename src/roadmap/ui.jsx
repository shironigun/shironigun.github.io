import { CheckIcon } from '../components/Icons';
import s from './Roadmap.module.css';

export const PILLAR_ORDER = ['SF', 'PM', 'AI', 'EV', 'GV'];
export const PILLAR_SHORT = { SF: 'Foundations', PM: 'Product', AI: 'Applied AI', EV: 'Evaluation', GV: 'Governance' };
export const STATUS_NAME = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  'resources-done': 'Resources completed',
  'exercise-done': 'Exercise completed',
  demonstrated: 'Demonstrated',
  validated: 'Independently validated',
};
export const STATE_NAME = { locked: 'Locked: prerequisites not met', available: 'Ready to start', active: 'In progress', done: 'Demonstrated' };
export const BASELINE = ['New', 'Familiar', 'Developing', 'Demonstrated'];
export const LEVEL_NAME = ['', 'Understand', 'Apply', 'Evaluate', 'Lead'];
export const PRIORITY_NAME = { E: 'Essential', I: 'Important', S: 'Specialised' };

export function pillarName(idx, id) {
  if (id === 'SF') return idx.foundations.name;
  return idx.pillars.find((p) => p.id === id)?.name || id;
}

export const LockIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);
export const DotIcon = (p) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}><circle cx="12" cy="12" r="5" fill="currentColor" /></svg>
);
export const RingIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" {...p}><circle cx="12" cy="12" r="7" /></svg>
);

export function StateIcon({ state, validated }) {
  if (state === 'done') return <CheckIcon className={`${s.stateIcon} ${validated ? s.iconValidated : s.iconDone}`} />;
  if (state === 'locked') return <LockIcon className={`${s.stateIcon} ${s.iconLocked}`} />;
  if (state === 'active') return <DotIcon className={`${s.stateIcon} ${s.iconActive}`} />;
  return <RingIcon className={`${s.stateIcon} ${s.iconAvailable}`} />;
}

export function CostBadge({ r }) {
  if (r.cost === 'free') return <span className={`${s.badge} ${s.badgeFree}`}>Free</span>;
  if (r.cost === 'pro') {
    const label = r.pro === 'verified' ? 'In Pro' : r.pro === 'unverified' ? 'Pro: unverified' : 'Pro';
    return <span className={`${s.badge} ${s.badgePro}`} title={r.pro === 'unverified' ? 'Inclusion in DeepLearning.AI Pro could not be verified' : 'Verified included in DeepLearning.AI Pro'}>{label}</span>;
  }
  return <span className={`${s.badge} ${s.badgePaid}`}>{r.price ? `Paid · ${r.price}` : 'Paid'}</span>;
}

export const TIER_NAME = { core: 'Core', recommended: 'Recommended', optional: 'Optional', reference: 'Reference', visual: 'Visual', alternative: 'Free alternative' };

export function Chip({ idx, progress, id, onOpen, stateOf, label }) {
  const node = idx.byId.get(id) || idx.projById.get(id);
  if (!node) return null;
  const state = stateOf ? stateOf(id) : null;
  return (
    <button type="button" className={s.chip} onClick={() => onOpen(idx.projById.has(id) ? 'p' : 'c', id)}>
      {state && <StateIcon state={state} validated={progress.comps[id]?.status === 'validated'} />}
      <span className={s.chipId}>{id}</span>
      <span>{label || node.title || node.name}</span>
    </button>
  );
}

export function Bar({ value, label, segments }) {
  return (
    <div className={s.bar} role="img" aria-label={label}>
      {segments
        ? segments.map((seg) => <span key={seg.key} className={`${s.barSeg} ${s[`seg_${seg.key}`]}`} style={{ width: `${seg.pct * 100}%` }} />)
        : <span className={s.barFill} style={{ width: `${Math.round(value * 100)}%` }} />}
    </div>
  );
}
