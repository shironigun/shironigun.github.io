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
export const STATE_NAME = { locked: 'Locked: prerequisites not met', available: 'Ready to start', active: 'In progress', done: 'Demonstrated', held: 'Done — waiting on prerequisites' };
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

// Held: done before its prerequisites were; a filled clock, because it is waiting, not finished.
export const HeldIcon = (p) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}><circle cx="12" cy="12" r="9" fill="currentColor" /><path d="M12 7.5V12l3.2 2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function StateIcon({ state, validated }) {
  if (state === 'held') return <HeldIcon className={`${s.stateIcon} ${s.iconHeld}`} />;
  if (state === 'done') return <CheckIcon className={`${s.stateIcon} ${validated ? s.iconValidated : s.iconDone}`} />;
  if (state === 'locked') return <LockIcon className={`${s.stateIcon} ${s.iconLocked}`} />;
  if (state === 'active') return <DotIcon className={`${s.stateIcon} ${s.iconActive}`} />;
  return <RingIcon className={`${s.stateIcon} ${s.iconAvailable}`} />;
}

// Cost is about learning the material: free, or paid. Some free courses sell extras (graded work, certificates);
// `extras` says what, and the label carries a short "paid extras" note.
export const costLabel = (r) => (r.cost === 'paid' ? (r.price ? `Paid · ${r.price}` : 'Paid') : r.extras ? 'Free · paid extras' : 'Free');

export function CostBadge({ r }) {
  if (r.cost === 'paid') return <span className={`${s.badge} ${s.badgePaid}`}>{costLabel(r)}</span>;
  if (r.extras) return <span className={`${s.badge} ${s.badgeFree}`} title={r.extras}>Free · paid extras</span>;
  return <span className={`${s.badge} ${s.badgeFree}`}>Free</span>;
}

// The platform a resource comes from: its provider without the partner or author in brackets
// ("DeepLearning.AI (with Arize AI)" and "DeepLearning.AI and Stanford Online" are both DeepLearning.AI).
export const platformOf = (r) => r.provider.replace(/\s*\(.*?\)/g, '').replace(/\s+(with|and)\s.*$/, '').trim();

// Resource formats, grouped so the filter stays short.
export const FORMATS = [
  { value: 'course', label: 'Courses', types: ['course', 'specialization', 'lecture-series'] },
  { value: 'video', label: 'Videos', types: ['video'] },
  { value: 'interactive', label: 'Interactive', types: ['interactive', 'explorable', 'simulation', 'game'] },
  { value: 'doc', label: 'Docs and tools', types: ['doc', 'tool', 'pattern-library'] },
  { value: 'article', label: 'Articles and papers', types: ['article', 'paper'] },
  { value: 'book', label: 'Books', types: ['book'] },
  { value: 'standard', label: 'Standards and law', types: ['standard', 'law'] },
];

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

// A practice challenge as a chip (a "Practise" list on a competency page). Only an id and a title: no brief or reference.
export function ChallengeChip({ challenge, onOpen }) {
  return (
    <button type="button" className={s.chip} onClick={() => onOpen('h', challenge.id)}>
      <span className={s.chipId}>{challenge.id}</span>
      <span>{challenge.title}</span>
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
