import { useEffect, useState } from 'react';
import { pillarName } from './ui';
import p from './Panel.module.css';
import { extraDescriptions } from './data';

// Shared parts of the right-hand panel, modelled on roadmap.sh's node panel: a slim bar with the
// path back and a status switch, a large title, one short paragraph, then boxed resource lists.

export const TYPE_NAME = { concept: 'Concept', skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };

const RES_TYPE = {
  video: 'Video', 'lecture-series': 'Video', article: 'Article', paper: 'Paper', doc: 'Docs', course: 'Course',
  specialization: 'Course', interactive: 'Interactive', explorable: 'Explorable', simulation: 'Simulation', game: 'Game', 'pattern-library': 'Patterns', book: 'Book', standard: 'Standard', law: 'Law', tool: 'Tool',
};
const RES_TONE = {
  video: 'violet', 'lecture-series': 'violet', article: 'amber', paper: 'slate', doc: 'blue', course: 'teal',
  specialization: 'teal', interactive: 'violet', explorable: 'violet', simulation: 'violet', game: 'violet', 'pattern-library': 'violet', book: 'rose', standard: 'slate', law: 'slate', tool: 'blue',
};

export function TypeBadge({ type }) {
  return <span className={`${p.badge} ${p['tone_' + (RES_TONE[type] || 'slate')]}`}>{RES_TYPE[type] || 'Link'}</span>;
}

// Top bar: back link and breadcrumb on the left, controls on the right (the close button sits beside it).
export function PanelBar({ back, idx, pillar, crumbs = [], children }) {
  return (
    <div className={p.bar}>
      <div className={p.barLeft}>
        {back && <button type="button" className={p.back} onClick={back.go}>← {back.label}</button>}
        <p className={p.crumb}>
          <span className={p.dot} aria-hidden="true" />
          <span>{pillarName(idx, pillar)}</span>
          {crumbs.map((c) => (
            <span key={c.key} className={p.crumbPart}>
              <span aria-hidden="true" className={p.sep}>/</span>
              {c.onClick ? <button type="button" className={p.crumbLink} onClick={c.onClick}>{c.label}</button> : <span>{c.label}</span>}
            </span>
          ))}
        </p>
      </div>
      {children && <div className={p.barRight}>{children}</div>}
    </div>
  );
}

// A compact status switch (roadmap.sh's Learning / Done / Skip).
export function StatusSwitch({ value, options, onChange, label }) {
  return (
    <div className={p.status} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={`${p.statusBtn} ${p['st_' + o.value] || ''}`} onClick={() => onChange(value === o.value ? options[0].value : o.value)}>
          {o.icon && <span aria-hidden="true">{o.icon}</span>}{o.label}
        </button>
      ))}
    </div>
  );
}

export function PanelTitle({ children, kicker }) {
  return (
    <div className={p.titleBlock}>
      {kicker && <p className={p.kicker}>{kicker}</p>}
      <h2 id="detail-title" className={p.title}>{children}</h2>
    </div>
  );
}

export function Lead({ children }) {
  return children ? <p className={p.lead}>{children}</p> : null;
}

// One boxed list (Free resources, Paid and Pro resources...).
export function ResBox({ title, icon, tone, note, children }) {
  return (
    <section className={`${p.box} ${p['box_' + tone] || ''}`}>
      <h3 className={p.boxTitle}><span aria-hidden="true" className={p.boxIcon}>{icon}</span>{title}</h3>
      {note && <p className={p.boxNote}>{note}</p>}
      <ul className={p.rows}>{children}</ul>
    </section>
  );
}

// A resource row: type badge, linked title, then a quiet line (which part, provider, cost).
export function ResRow({ r, part, done, tier, onDetails, control, more }) {
  return (
    <li className={`${p.row} ${done ? p.rowDone : ''}`}>
      {control}
      <div className={p.rowBody}>
        <p className={p.rowMain}>
          <TypeBadge type={r.type} />
          <a className={p.rowLink} href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
          {tier && <span className={`${p.tier} ${p['tier_' + tier]}`}>{tier === 'core' ? 'Core' : tier === 'recommended' ? 'Recommended' : 'Optional'}</span>}
        </p>
        <p className={p.rowSub}>
          {part && <span className={p.part}>{part}</span>}
          <span>{r.provider}</span>
          {r.cost !== 'free' && <span className={p.cost}>{r.cost === 'pro' ? 'DeepLearning.AI Pro' : r.price ? `Paid · ${r.price}` : 'Paid'}</span>}
          {onDetails && <button type="button" className={p.rowMore} onClick={onDetails}>What it teaches</button>}
        </p>
        {more}
      </div>
    </li>
  );
}

// Split a resource list into roadmap.sh's two boxes.
export function splitByCost(list, getR) {
  const free = [];
  const paid = [];
  for (const x of list) (getR(x).cost === 'free' ? free : paid).push(x);
  return { free, paid };
}

export function Section({ title, count, children, action }) {
  return (
    <section className={p.section}>
      <h3 className={p.h3}>{title}{count != null && <span className={p.count}>{count}</span>}{action}</h3>
      {children}
    </section>
  );
}

export function Chips({ children }) {
  return <div className={p.chips}>{children}</div>;
}

export function TopicChip({ t, state, onClick }) {
  return (
    <button type="button" className={`${p.chip} ${state === true ? p.chipDone : state === 'learning' ? p.chipLearning : state === 'skip' ? p.chipSkip : ''}`} onClick={onClick}>
      {state === true && <span aria-hidden="true" className={p.chipTick}>✓</span>}
      <span>{t.t}</span>
      {TYPE_NAME[t.type] && t.type !== 'concept' && <span className={p.chipType}>{TYPE_NAME[t.type]}</span>}
      {state === true && <span className="visually-hidden">, done</span>}
    </button>
  );
}

// Topic descriptions live in their own file, loaded the first time a topic opens.
let descCache = null;
let descPromise = null;
export function useDescription(id) {
  const [map, setMap] = useState(descCache);
  useEffect(() => {
    let live = true;
    descPromise ||= import('../content/roadmap/descriptions.json').then((m) => { descCache = { ...(m.default || m), ...extraDescriptions }; return descCache; });
    descPromise.then((d) => { if (live) setMap(d); }).catch(() => { if (live) setMap({}); });
    return () => { live = false; };
  }, []);
  const ready = map || descCache;
  return ready ? ready[id] || '' : null;
}

// "Take the whole course": what the parts the roadmap skips would add, with a verdict for this goal.
const VERDICT = { worth: 'Worth it', optional: 'Optional depth', skip: 'Skip the rest' };
export function FullCourse({ full, open = false }) {
  if (!full) return null;
  const adds = full.adds || [];
  const body = (
    <>
      {full.whole && <p className={p.fullWhole}>{full.whole}</p>}
      {adds.length > 0 && (
        <ul className={p.fullList}>{adds.map((a) => <li key={a}>{a}</li>)}</ul>
      )}
      {full.verdictText && <p className={p.fullVerdict}>{full.verdictText}</p>}
      {full.certificate && <p className={p.fullMeta}>{full.certificate}</p>}
      {full.unverified && <p className={p.fullMeta}>Syllabus not verified.</p>}
    </>
  );
  const head = (
    <>
      <span className={p.fullLabel}>{adds.length ? 'Take the whole course' : 'The whole course'}</span>
      {full.extraHours ? <span className={p.fullHours}>about {full.extraHours} h more</span> : null}
      {full.verdict && <span className={`${p.verdict} ${p['verdict_' + full.verdict]}`}>{VERDICT[full.verdict]}</span>}
    </>
  );
  if (open) return <div className={p.fullBox}><p className={p.fullHead}>{head}</p>{body}</div>;
  return <details className={p.full}><summary className={p.fullHead}>{head}</summary>{body}</details>;
}
