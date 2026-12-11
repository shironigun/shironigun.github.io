import { PROJECT_COLUMNS } from './logic';
import { Glyph } from './canvas/nodes';
import { STATE_UI, stateLabel } from './ProjectsLine';
import s from './Projects.module.css';

const COLUMN = {
  locked: { title: 'Locked', empty: 'Nothing is locked: every project can be started once you reach it.' },
  ready: { title: 'Ready', empty: 'Complete the required preparation to unlock your next project.' },
  active: { title: 'In progress', empty: 'Start a ready project and it moves here.' },
  delivered: { title: 'Delivered', empty: 'Deliver a project, with every deliverable and a link to your work, and it lands here.' },
};

// What still blocks a project, shortest first: prerequisite projects, then competencies, then "+N more".
function Blockers({ v, max = 3 }) {
  const all = [...v.missingProjects, ...v.missingCompetencies];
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

// The board: the same model as the line, grouped by computed state. Nothing is dragged; order stays P1 to P5.
export default function ProjectsBoard({ ctx, views }) {
  return (
    <div className={s.board}>
      {PROJECT_COLUMNS.map((col) => {
        // Majors keep their P1 to P5 order; mini-projects follow them in each column.
        const list = [...views.filter((v) => v.column === col && v.kind !== 'mini'), ...views.filter((v) => v.column === col && v.kind === 'mini')];
        return (
          <section key={col} className={s.column} aria-labelledby={`col-${col}`}>
            <h2 id={`col-${col}`} className={s.colHead}>{COLUMN[col].title}<span className={s.colCount}>{list.length}</span></h2>
            {list.length ? <ol className={s.cards}>{list.map((v) => <Card key={v.id} v={v} openItem={ctx.openItem} />)}</ol>
              : <p className={s.colEmpty}>{COLUMN[col].empty}</p>}
          </section>
        );
      })}
    </div>
  );
}
