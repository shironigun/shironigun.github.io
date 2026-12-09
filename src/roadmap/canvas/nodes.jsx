import { createContext, memo, useContext } from 'react';
import { Handle, Position } from '@xyflow/react';
import { LEVEL_NAME, pillarName, PRIORITY_NAME, STATE_NAME } from '../ui';
import { missingPrereqs, projectStatusOf, stepsOf, STEP_NAMES } from '../logic';
import s from './Canvas.module.css';

export const CanvasContext = createContext(null);

// Invisible connection points: top and bottom for the spine and dependency lines, left and right for branches.
function Handles() {
  return (
    <>
      <Handle type="target" position={Position.Top} id="t" className={s.handle} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} id="b" className={s.handle} isConnectable={false} />
      <Handle type="source" position={Position.Left} id="l" className={s.handle} isConnectable={false} />
      <Handle type="source" position={Position.Right} id="r" className={s.handle} isConnectable={false} />
      <Handle type="target" position={Position.Left} id="l" className={s.handle} isConnectable={false} />
      <Handle type="target" position={Position.Right} id="r" className={s.handle} isConnectable={false} />
    </>
  );
}

// State glyphs drawn without colour meaning: outline (to do), half (in progress), check (done), lock.
export function Glyph({ state, size = 16 }) {
  const common = { width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': true, className: `${s.glyph} ${s[`g_${state}`]}` };
  if (state === 'done') return <svg {...common}><circle cx="8" cy="8" r="7" /><path d="M4.6 8.2l2.2 2.2 4.6-4.8" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  if (state === 'active') return <svg {...common}><circle cx="8" cy="8" r="6.2" fill="none" strokeWidth="1.6" /><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" /></svg>;
  if (state === 'locked') return <svg {...common}><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" strokeWidth="1.5" /><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" strokeWidth="1.5" /></svg>;
  return <svg {...common}><circle cx="8" cy="8" r="6.2" fill="none" strokeWidth="1.6" /></svg>;
}

const MilestoneNode = memo(({ data }) => {
  const { idx, states, currentPhase } = useContext(CanvasContext);
  const ph = data.phase;
  const list = idx.competencies.filter((c) => c.phase === ph.id);
  const done = list.filter((c) => states[c.id] === 'done').length;
  const here = ph.id === currentPhase;
  return (
    <div className={`${s.milestone} ${here ? s.msHere : ''}`} style={{ width: data.w }}>
      <Handles />
      <div className={s.msTop}>
        <span className={s.msBadge}>Phase {ph.id} of {idx.phases.length}</span>
        {here && <span className={s.msYou}>You are here</span>}
        <span className={s.msMeta}>About {ph.months} months · {ph.hours} h</span>
      </div>
      <h3 className={s.msName}>{ph.name}</h3>
      <p className={s.msFocus}>{ph.focus}</p>
      <div className={s.msBar} role="img" aria-label={`${done} of ${list.length} demonstrated`}><span style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} /></div>
    </div>
  );
});

const TopicNode = memo(({ data }) => {
  const { idx, states, rel, filtering } = useContext(CanvasContext);
  const done = data.ids.filter((id) => states[id] === 'done').length;
  return (
    <div className={`${s.topic} ${s[`p_${data.pillar}`]} ${(rel || filtering) ? s.dimSoft : ''}`} style={{ width: data.w }}>
      <Handles />
      <span className={s.topicName}>{pillarName(idx, data.pillar)}</span>
      <span className={s.topicCount}>{done}/{data.ids.length}</span>
    </div>
  );
});

const CompNode = memo(({ data }) => {
  const { idx, progress, states, rel, visible, filtering, openItem, selected, setHover, nextUp, onFocusNode } = useContext(CanvasContext);
  const c = idx.byId.get(data.id);
  const st = states[c.id];
  const r = rel?.[c.id];
  const dim = (filtering && !visible.has(c.id)) || (rel && !r);
  const steps = stepsOf(idx, progress, c.id);
  const focus = progress.focus.includes(c.id);
  const relText = r === 'needs' ? ' Required first.' : r === 'helps' ? ' Helps first.' : r === 'unlocks' ? ' Unlocked by the focused competency.' : '';
  return (
    <div className={`${s.compWrap} ${s[`p_${c.pillar}`]} ${dim ? s.dim : ''}`} style={{ width: 280 }}>
      <Handles />
      {(focus || nextUp === c.id) && <span className={`${s.flag} ${focus ? s.flagFocus : s.flagNext}`}>{focus ? 'In focus' : 'Next up'}</span>}
      <button
        type="button"
        className={[s.comp, s[`st_${st}`], r ? s[`rel_${r}`] : '', selected === c.id ? s.selected : '', focus ? s.isFocus : ''].join(' ')}
        onClick={() => openItem('c', c.id)}
        onMouseEnter={() => setHover(c.id)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => { setHover(c.id); onFocusNode(c.id); }}
        onBlur={() => setHover(null)}
        aria-label={`${c.id} ${c.title}. ${STATE_NAME[st]}. ${steps.count} of 5 steps done. ${PRIORITY_NAME[c.priority]}. Target level ${c.target}, ${LEVEL_NAME[c.target]}. About ${c.hours} hours.${focus ? ' In your focus.' : ''}${relText}`}
      >
        <span className={s.compHead}>
          <Glyph state={st} />
          <span className={s.compTitle}>{c.title}</span>
        </span>
        {data.inline && c.topics?.length > 0 && (
          <span className={s.compTopics}>{c.topics.map((t) => <span key={t}>{t}</span>)}</span>
        )}
        <span className={s.compMeta}>
          <span>{c.id}</span><span aria-hidden="true">·</span><span>L{c.target} {LEVEL_NAME[c.target]}</span><span aria-hidden="true">·</span><span>{c.hours} h</span>
          {c.priority !== 'E' && <span className={s.compOpt}>{PRIORITY_NAME[c.priority]}</span>}
        </span>
        <span className={s.tracker} aria-hidden="true" title={STEP_NAMES.map((n, i) => `${n}: ${steps.done[i] ? 'done' : 'to do'}`).join(', ')}>
          {steps.done.map((d, i) => <span key={STEP_NAMES[i]} className={d ? s.segOn : ''} />)}
        </span>
      </button>
    </div>
  );
});

const LeafNode = memo(({ data }) => {
  const { states, rel, visible, filtering, openItem, setHover } = useContext(CanvasContext);
  const done = states[data.comp] === 'done';
  const dim = (filtering && !visible.has(data.comp)) || (rel && !rel[data.comp]);
  return (
    <div className={`${s.leafWrap} ${s[`p_${data.pillar}`]} ${dim ? s.dim : ''}`} style={{ width: 216 }}>
      <Handles />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className={`${s.leaf} ${done ? s.leafDone : ''} ${data.side === 'left' ? s.leafLeft : ''}`}
        onClick={() => openItem('c', data.comp)}
        onMouseEnter={() => setHover(data.comp)}
        onMouseLeave={() => setHover(null)}
        title={data.text}
      >
        <span className={s.leafText}>{data.text}</span>
      </button>
    </div>
  );
});

const PROJECT_NAMES = { 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Validated' };
const ProjectNode = memo(({ data }) => {
  const { idx, progress, openItem, filtering, rel } = useContext(CanvasContext);
  const p = idx.projById.get(data.id);
  const ps = projectStatusOf(progress, p.id);
  const missing = missingPrereqs(idx, progress, p.id);
  const locked = missing.length > 0 && ps === 'not-started';
  return (
    <div className={`${s.projectWrap} ${(filtering || rel) ? s.dimSoft : ''}`} style={{ width: data.w }}>
      <Handles />
      <button type="button" className={`${s.project} ${locked ? s.projectLocked : ''}`} onClick={() => openItem('p', p.id)}
        aria-label={`Project ${p.id.slice(1)} checkpoint: ${p.name}. ${PROJECT_NAMES[ps] || (locked ? `Locked, ${missing.length} prerequisites to go` : 'Ready to start')}.`}>
        <span className={s.diamond} aria-hidden="true"><span>{locked ? <Glyph state="locked" size={14} /> : p.id.slice(1)}</span></span>
        <span className={s.projectText}>
          <span className={s.projectTag}>Checkpoint · P{p.id.slice(1)} · {p.hours} h</span>
          <span className={s.projectName}>{p.name}</span>
          <span className={s.projectState}>{PROJECT_NAMES[ps] || (locked ? `Unlocks when ${missing.length} prerequisite${missing.length === 1 ? ' is' : 's are'} met` : 'Ready to start')}</span>
        </span>
      </button>
    </div>
  );
});

const DestinationNode = memo(({ data }) => {
  const { idx } = useContext(CanvasContext);
  return (
    <div className={s.destination} style={{ width: data.w }}>
      <Handles />
      <span className={s.msBadge}>Destination</span>
      <h3 className={s.msName}>{idx.meta.destination}</h3>
      <p className={s.msFocus}>{idx.meta.principle}</p>
    </div>
  );
});

export const nodeTypes = { milestone: MilestoneNode, topic: TopicNode, comp: CompNode, leaf: LeafNode, project: ProjectNode, destination: DestinationNode };
