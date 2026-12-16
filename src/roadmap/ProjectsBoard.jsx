import { PROJECT_COLUMNS, challengeStatus } from './logic';
import { Glyph } from './canvas/nodes';
import { MAX_ATTEMPTS } from './challengeMerge';
import { STATE_UI, CHALLENGE_GLYPH, stateLabel } from './ProjectsLine';
import s from './Projects.module.css';

const COLUMN = {
  locked: { title: 'Locked', empty: 'Nothing is locked: every project can be started once you reach it.' },
  ready: { title: 'Ready', empty: 'Complete the required preparation to unlock your next project.' },
  active: { title: 'In progress', empty: 'Start a ready project and it moves here.' },
  delivered: { title: 'Delivered', empty: 'Deliver a project, with every deliverable and a link to your work, and it lands here.' },
};

// What still blocks a project, in the needsFirst order (the same list as every other "Needs" line), then "+N more".
function Blockers({ v, max = 3 }) {
  const all = v.missing;
  if (!all.length) return null;
  return (
    <p className={s.blockers}>
      <span className={s.blockLabel}>{v.state === 'held' ? 'Counts once done:' : 'Needs:'}</span>
      {all.slice(0, max).map((id) => <span key={id} className={s.tag}>{id}</span>)}
      {all.length > max && <span className={s.tagMore}>+{all.length - max} more</span>}
    </p>
  );
}

function Card({ v, openItem }) {
  const ui = STATE_UI[v.state];
  const pct = v.deliverablesTotal ? (v.deliverablesDone / v.deliverablesTotal) * 100 : 0;
  return (
    <li className={`${s.card} ${s[`cd_${v.state}`]} ${v.isNext ? s.isNext : ''}`}>
      {v.isNext && <span className={s.nextRibbon}>Next</span>}
      <p className={s.cardTop}>
        <span className={s.cardState} title={stateLabel(v)}><Glyph state={ui.glyph} size={13} /> {v.state === 'held' ? "Doesn't count yet — waiting on prerequisites" : stateLabel(v)}</span>
        <span className={s.cardPhase}>{v.kind === 'mini' && <span className={s.miniChip}>Mini-project</span>} Phase {v.phase}</span>
      </p>
      <h3 className={s.cardTitle}>
        <button type="button" className={s.cardOpen} onClick={() => openItem('p', v.id)}>
          <span className={s.cardId}>{v.id}</span> {v.project.name}
        </button>
      </h3>
      {v.startable === false && <p className={s.heldNote}>Not ready: {v.startableReason}</p>}
      {v.state === 'held' && <p className={s.heldNote}>Delivered on record. Your work is kept; it counts once its prerequisites are done.</p>}
      <p className={s.cardPurpose}>{v.project.summary}</p>
      <p className={s.cardMeta}><span>{v.hours} h</span><span>Required {v.requiredMet}/{v.required.length}</span><span>Deliverables {v.deliverablesDone}/{v.deliverablesTotal}</span></p>
      <span className={s.cardBar} aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
      {(v.state === 'locked' || v.state === 'held') && <Blockers v={v} />}
    </li>
  );
}

// A practice challenge: its own card in the same style. Its states are its own (never a lock), and it never counts.
function ChallengeCard({ it, openItem }) {
  const open = () => openItem(it.destination.kind, it.destination.id);
  return (
    <li className={`${s.card} ${s.cdCh} ${s[`cdc_${it.state}`]}`}>
      <p className={s.cardTop}>
        <span className={s.cardState}><Glyph state={CHALLENGE_GLYPH[it.state]} size={13} /> {challengeStatus(it)}</span>
        <span className={s.cardPhase}>Phase {it.phase}</span>
      </p>
      <h3 className={s.cardTitle}>
        <button type="button" className={s.cardOpen} onClick={open}>
          <span className={s.cardId}>{it.id}</span> {it.title}
        </button>
      </h3>
      {it.draft && it.submitted > 0 && <p className={s.heldNote}>Draft in progress</p>}
      <p className={s.cardMeta}><span>{it.type === 'defence' ? 'Defence' : 'Diagnostic'}</span><span>{it.minutes} min</span><span>{it.attempts} of {MAX_ATTEMPTS} attempts</span></p>
      <p className={s.blockers}>
        <span className={s.blockLabel}>Best after:</span>
        {it.bestAfter.map((b) => <span key={b.id} className={`${s.tag} ${b.met ? '' : s.tagLater}`} title={b.title}>{b.id}</span>)}
      </p>
    </li>
  );
}

// The board: the same model as the line, grouped by computed state. Nothing is dragged; inside a column the order is the
// practical order (practicalItems), the same one the line and the keys use. Items that tie are shown under a "no order" note.
// Practice challenges follow the four columns in their own section: optional, and never part of what counts.
const NoOrder = () => <li className={s.groupNote}>No order among these</li>;
// Cards with a note before the first of each tied group.
const withNotes = (list, card) => list.flatMap((it, i) => (it.group && it.group !== list[i - 1]?.group ? [<NoOrder key={`g-${it.id}`} />, card(it)] : [card(it)]));

export default function ProjectsBoard({ ctx, items = [] }) {
  const chs = items.filter((it) => it.kind === 'challenge');
  return (
    <>
    <div className={s.board}>
      {PROJECT_COLUMNS.map((col) => {
        const list = items.filter((it) => it.kind !== 'challenge' && it.v.column === col);
        return (
          <section key={col} className={s.column} aria-labelledby={`col-${col}`}>
            <h2 id={`col-${col}`} className={s.colHead}>{COLUMN[col].title}<span className={s.colCount}>{list.length}</span></h2>
            {list.length ? <ol className={s.cards}>{withNotes(list, (it) => <Card key={it.id} v={it.v} openItem={ctx.openItem} />)}</ol>
              : <p className={s.colEmpty}>{COLUMN[col].empty}</p>}
          </section>
        );
      })}
    </div>
    {chs.length > 0 && (
      <section className={s.chSection} aria-labelledby="col-challenges">
        <h2 id="col-challenges" className={s.colHead}>Practice challenges<span className={s.colCount}>{chs.length}</span></h2>
        <ol className={`${s.cards} ${s.chCards}`}>{withNotes(chs, (it) => <ChallengeCard key={it.id} it={it} openItem={ctx.openItem} />)}</ol>
      </section>
    )}
    </>
  );
}
