import { Glyph } from './nodes';
import s from './Canvas.module.css';

// One layout for every map's help (12 Dec 2026, his call: the old help read as a wall of text).
// Sections; each row is a small sample of what is on the map, a bold name and at most one short line.

export function HelpSection({ title, children }) {
  return (
    <section className={s.hSec}>
      <h3 className={s.hTitle}>{title}</h3>
      {children}
    </section>
  );
}

export function HelpRow({ sample, name, children }) {
  return (
    <div className={s.hRow}>
      <span className={s.hSample} aria-hidden="true">{sample}</span>
      <span className={s.hText}><strong>{name}</strong>{children && <span>{children}</span>}</span>
    </div>
  );
}

const STATES = [['available', 'Ready to start'], ['active', 'In progress'], ['done', 'Demonstrated'], ['locked', 'Locked'], ['held', 'Waiting on prerequisites']];
export function StateGrid() {
  return (
    <ul className={s.hStates}>
      {STATES.map(([st, label]) => <li key={st}><Glyph state={st} size={15} /> {label}</li>)}
    </ul>
  );
}

// [keys, what it does]; keys is a list of key names shown as chips.
export function HelpControls({ rows }) {
  const base = [[['Scroll'], 'Move'], [['Ctrl', 'Scroll'], 'Zoom (or pinch)'], [['Drag'], 'Pan']];
  return (
    <dl className={s.hKeys}>
      {[...base, ...rows].map(([keys, what]) => (
        <div key={what}>
          <dt>{keys.map((k, i) => <span key={k}>{i > 0 && <span className={s.hPlus}>+</span>}<kbd>{k}</kbd></span>)}</dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
}

// Small samples of map elements.
export const SampleCard = ({ bar = false }) => <span className={`${s.sCard} ${bar ? s.sCardBar : ''}`} />;
export const SampleChip = ({ children, className = '' }) => <span className={`${s.sChip} ${className}`}>{children}</span>;
export const SampleLine = ({ className = '' }) => <span className={`${s.lineKey} ${className}`} />;
