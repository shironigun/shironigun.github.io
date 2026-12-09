import { createContext, memo, useContext } from 'react';
import { Handle, Position } from '@xyflow/react';
import { STATE_NAME, StateIcon, LEVEL_NAME, pillarName, PRIORITY_NAME } from '../ui';
import { missingPrereqs, projectStatusOf, statusOf } from '../logic';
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

const MilestoneNode = memo(({ data }) => {
  const { idx, states } = useContext(CanvasContext);
  const ph = data.phase;
  const list = idx.competencies.filter((c) => c.phase === ph.id);
  const done = list.filter((c) => states[c.id] === 'done').length;
  const pct = list.length ? (done / list.length) * 100 : 0;
  return (
    <div className={s.milestone} style={{ width: data.w || 580 }}>
      <Handles />
      <p className={s.msKicker}>Phase {ph.id} of {idx.phases.length} <span>·</span> about {ph.months} months <span>·</span> {ph.hours} h</p>
      <h3 className={s.msName}>{ph.name}</h3>
      <p className={s.msFocus}>{ph.focus}</p>
      <div className={s.msBar}><span style={{ width: `${pct}%` }} /></div>
      <p className={s.msCount}>{done} of {list.length} competencies demonstrated</p>
    </div>
  );
});

const TopicNode = memo(({ data }) => {
  const { idx, states } = useContext(CanvasContext);
  const done = data.ids.filter((id) => states[id] === 'done').length;
  return (
    <div className={`${s.topic} ${s[`p_${data.pillar}`]}`} style={{ width: 250 }}>
      <Handles />
      <span className={s.topicName}>{pillarName(idx, data.pillar)}</span>
      <span className={s.topicCount}>{done}/{data.ids.length}</span>
    </div>
  );
});

const CompNode = memo(({ data }) => {
  const { idx, progress, states, rel, visible, filtering, openItem, showTopics, selected, setHover } = useContext(CanvasContext);
  const c = idx.byId.get(data.id);
  const st = states[c.id];
  const r = rel?.[c.id];
  const dim = (filtering && !visible.has(c.id)) || (rel && !r);
  const relText = r === 'needs' ? ' Required first.' : r === 'helps' ? ' Helps first.' : r === 'unlocks' ? ' Unlocked by the focused competency.' : '';
  return (
    <div className={`${s.compWrap} ${s[`p_${c.pillar}`]} ${dim ? s.dim : ''}`} style={{ width: 300 }}>
      <Handles />
      <button
        type="button"
        className={[s.comp, s[`st_${st}`], r ? s[`rel_${r}`] : '', selected === c.id ? s.selected : '', c.priority === 'E' ? s.essential : ''].join(' ')}
        onClick={() => openItem('c', c.id)}
        onMouseEnter={() => setHover(c.id)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(c.id)}
        onBlur={() => setHover(null)}
        aria-label={`${c.id} ${c.title}. ${STATE_NAME[st]}. ${PRIORITY_NAME[c.priority]}. Target level ${c.target}, ${LEVEL_NAME[c.target]}. About ${c.hours} hours.${relText}`}
      >
        <span className={s.compHead}>
          <StateIcon state={st} validated={statusOf(progress, c.id) === 'validated'} />
          <span className={s.compTitle}>{c.title}</span>
          <span className={s.compLevel} title={`Target: L${c.target} ${LEVEL_NAME[c.target]}`}>L{c.target}</span>
        </span>
        {showTopics && c.topics?.length > 0 && (
          <span className={s.compTopics}>
            {c.topics.map((t) => <span key={t}>{t}</span>)}
          </span>
        )}
        <span className={s.compFoot}>
          <span>{c.id}</span>
          <span>{c.hours} h</span>
          {c.priority !== 'E' && <span className={s.compPriority}>{PRIORITY_NAME[c.priority]}</span>}
        </span>
      </button>
    </div>
  );
});

const PROJECT_NAMES = { 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Validated' };
const ProjectNode = memo(({ data }) => {
  const { idx, progress, openItem, filtering, rel } = useContext(CanvasContext);
  const p = idx.projById.get(data.id);
  const ps = projectStatusOf(progress, p.id);
  const locked = missingPrereqs(idx, progress, p.id).length > 0;
  return (
    <div className={`${s.projectWrap} ${(filtering || rel) ? s.dimSoft : ''}`} style={{ width: data.w || 540 }}>
      <Handles />
      <button type="button" className={`${s.project} ${locked && ps === 'not-started' ? s.projectLocked : ''}`} onClick={() => openItem('p', p.id)}>
        <span className={s.diamond} aria-hidden="true" />
        <span className={s.projectText}>
          <span className={s.projectTag}>Project {p.id.slice(1)} · checkpoint · about {p.hours} h</span>
          <span className={s.projectName}>{p.name}</span>
          <span className={s.projectState}>{PROJECT_NAMES[ps] || (locked ? 'Unlocks when its prerequisites are met' : 'Ready to start')}</span>
        </span>
      </button>
    </div>
  );
});

const DestinationNode = memo(({ data }) => {
  const { idx } = useContext(CanvasContext);
  return (
    <div className={s.destination} style={{ width: data.w || 580 }}>
      <Handles />
      <p className={s.msKicker}>Destination</p>
      <h3 className={s.msName}>{idx.meta.destination}</h3>
      <p className={s.msFocus}>{idx.meta.principle}</p>
    </div>
  );
});

export const nodeTypes = { milestone: MilestoneNode, topic: TopicNode, comp: CompNode, project: ProjectNode, destination: DestinationNode };
