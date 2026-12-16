import { phaseAnchor } from '../evidenceModel';
import { createContext, memo, useContext } from 'react';
import { Handle, Position } from '@xyflow/react';
import { costLabel, LEVEL_NAME, pillarName, PRIORITY_NAME, STATE_NAME } from '../ui';
import { missingPrereqs, projectState, projectStatusOf, stepsOf, STEP_NAMES } from '../logic';
import { resourceDone } from '../model';
import { resourceUnits } from '../tabModel';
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
export function Glyph({ state, size = 16, filled = false }) {
  const common = { width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': true, className: `${s.glyph} ${s[`g_${state}`]}` };
  if (state === 'held') return <svg {...common}><circle cx="8" cy="8" r="7" /><path d="M8 4.6V8l2.4 1.6" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  if (filled && state === 'active') return <svg {...common}><circle cx="8" cy="8" r="7" className={s.gWash} /><path d="M8 1a7 7 0 0 1 0 14z" /></svg>;
  if (filled && state === 'locked') return <svg {...common}><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" strokeWidth="1.6" /><rect x="3" y="6.6" width="10" height="7.4" rx="1.8" className={s.gSolid} /></svg>;
  if (filled && state !== 'done') return <svg {...common}><circle cx="8" cy="8" r="7" className={s.gWash} /><circle cx="8" cy="8" r="3" /></svg>;
  if (state === 'done') return <svg {...common}><circle cx="8" cy="8" r="7" /><path d="M4.6 8.2l2.2 2.2 4.6-4.8" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  if (state === 'active') return <svg {...common}><circle cx="8" cy="8" r="6.2" fill="none" strokeWidth="1.6" /><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" /></svg>;
  if (state === 'locked') return <svg {...common}><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" strokeWidth="1.5" /><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" strokeWidth="1.5" /></svg>;
  return <svg {...common}><circle cx="8" cy="8" r="6.2" fill="none" strokeWidth="1.6" /></svg>;
}

const MilestoneNode = memo(({ data }) => {
  const { idx, states, currentPhase, go } = useContext(CanvasContext);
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
        {go && <button type="button" className={`${s.msWhy} nodrag nopan`} onClick={() => go({ view: 'method', open: null, anchor: phaseAnchor(ph.id) }, true)} aria-label={`Why this phase? Phase ${ph.id}, ${ph.name}`}>Why this phase?</button>}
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
    <div className={`${s.topic} ${data.layer !== undefined ? s[`lay_${data.layer ?? 'none'}`] : s[`p_${data.pillar}`]} ${data.parallel ? s.topicParallel : ''} ${(rel || filtering) ? s.dimSoft : ''}`} style={{ width: data.w }}>
      <Handles />
      <span className={s.topicName}>{data.label || pillarName(idx, data.pillar)}</span>
      <span className={s.topicCount}>{done}/{data.ids.length}</span>
    </div>
  );
});

const CompNode = memo(({ data }) => {
  const { idx, progress, states, rel, visible, filtering, openItem, selected, setHover, nextIds, onFocusNode, need } = useContext(CanvasContext);
  const c = idx.byId.get(data.id);
  const asks = need?.[c.id]; // on a rung's map: the level this rung asks, and the level the rung below asked
  const st = states[c.id];
  const r = rel?.[c.id];
  const dim = (filtering && !visible.has(c.id)) || (rel && !r);
  const steps = stepsOf(idx, progress, c.id);
  const focus = progress.focus.includes(c.id);
  const relText = r === 'needs' ? ' Required first.' : r === 'helps' ? ' Helps first.' : r === 'unlocks' ? ' Unlocked by the focused competency.' : '';
  return (
    <div className={`${s.compWrap} ${s[`p_${c.pillar}`]} ${dim ? s.dim : ''}`} style={{ width: 320 }}>
      <Handles />
      {(focus || nextIds.has(c.id)) && <span className={`${s.flag} ${focus ? s.flagFocus : s.flagNext}`}>{focus ? 'In focus' : nextIds.size > 1 ? 'Ready, any order' : 'Next up'}</span>}
      <button
        type="button"
        className={[s.comp, s[`st_${st}`], r ? s[`rel_${r}`] : '', selected === c.id ? s.selected : '', focus ? s.isFocus : ''].join(' ')}
        onClick={() => openItem('c', c.id)}
        onMouseEnter={() => setHover(c.id)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => { setHover(c.id); onFocusNode(c.id); }}
        onBlur={() => setHover(null)}
        aria-label={`${c.id} ${c.title}. ${STATE_NAME[st]}.${asks ? ` This rung needs level ${asks.level}, ${LEVEL_NAME[asks.level]}${asks.from < asks.level ? asks.from ? `, up from level ${asks.from} on the rung below` : ', new at this rung' : ''}.` : ''} ${steps.count} of 5 steps done. ${PRIORITY_NAME[c.priority]}. Target level ${c.target}, ${LEVEL_NAME[c.target]}. About ${c.hours} hours.${focus ? ' In your focus.' : ''}${relText}`}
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
          {asks ? <span className={`${s.compOpt} ${asks.from < asks.level ? s.compNew : ''}`}>{asks.from && asks.from < asks.level ? `L${asks.from}→` : ''}L{asks.level} needed</span> : c.priority !== 'E' && <span className={s.compOpt}>{PRIORITY_NAME[c.priority]}</span>}
        </span>
        <span className={s.tracker} aria-hidden="true" title={STEP_NAMES.map((n, i) => `${n}: ${steps.done[i] ? 'done' : 'to do'}`).join(', ')}>
          {steps.done.map((d, i) => <span key={STEP_NAMES[i]} className={d ? s.segOn : ''} />)}
        </span>
      </button>
    </div>
  );
});

const TYPE_TAG = { skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };

// A node of a competency's topic tree (or a competency group on the resources map).
const TNode = memo(({ data }) => {
  const { idx, progress, states, rel, visible, filtering, openItem, setHover, selectedTopic } = useContext(CanvasContext);
  const t = data.topic ? idx.topicById.get(data.topic) : null;
  const label = data.label || t?.t || '';
  const done = data.topic ? progress.topics?.[data.topic] === true || states[data.comp] === 'done' : false;
  const dim = (filtering && !visible.has(data.comp)) || (rel && !rel[data.comp]);
  const tag = t?.type && TYPE_TAG[t.type];
  const open = () => (data.topic ? openItem('t', data.topic) : openItem('c', data.comp));
  return (
    <div className={[s.tWrap, s['p_' + data.pillar], dim ? s.dim : ''].join(' ')} style={{ width: data.w }}>
      <Handles />
      <button
        type="button"
        tabIndex={-1}
        className={[s.tnode, s['d' + data.depth], data.group ? s.tGroup : '', done ? s.tDone : '', !done && data.topic && progress.topics?.[data.topic] === 'learning' ? s.tLearning : '', !done && data.topic && progress.topics?.[data.topic] === 'skip' ? s.tSkip : '', data.side === 'left' ? s.tLeft : '', selectedTopic && selectedTopic === data.topic ? s.tSelected : ''].join(' ')}
        onClick={open}
        onMouseEnter={() => setHover(data.comp)}
        onMouseLeave={() => setHover(null)}
        aria-label={label + (tag ? ', ' + tag : '') + (done ? ', done' : '')}
      >
        {tag && <span className={[s.tTag, s['tag_' + t.type]].join(' ')}>{tag}</span>}
        <span className={s.tText}>{label}</span>
        {done && <span className={s.tCheck} aria-hidden="true">✓</span>}
      </button>
    </div>
  );
});

// A main topic's sub-topics as one box of chips (level 2 chips, level 3 as smaller chips after them).
const TCluster = memo(({ data }) => {
  const { progress, states, rel, visible, filtering, openItem, setHover, selectedTopic } = useContext(CanvasContext);
  const dim = (filtering && !visible.has(data.comp)) || (rel && !rel[data.comp]);
  const compDone = states[data.comp] === 'done';
  return (
    <div className={[s.cWrap, s['p_' + data.pillar], dim ? s.dim : ''].join(' ')} style={{ width: data.w, height: data.h }}>
      <Handles />
      <div className={[s.cluster, data.side === 'left' ? s.clusterLeft : ''].join(' ')} onMouseEnter={() => setHover(data.comp)} onMouseLeave={() => setHover(null)}>
        {data.items.map((it) => {
          const tag = TYPE_TAG[it.type];
          const done = compDone || progress.topics?.[it.id] === true;
          return (
            <button key={it.id} type="button" tabIndex={-1} style={{ width: it.w, height: it.h }}
              className={[s.chip, it.depth === 3 ? s.chip3 : s.chip2, it.h > 28 ? s.chipWrap : '', done ? s.chipDone : '', !done && progress.topics?.[it.id] === 'learning' ? s.tLearning : '', !done && progress.topics?.[it.id] === 'skip' ? s.tSkip : '', selectedTopic === it.id ? s.tSelected : ''].join(' ')}
              onClick={() => openItem('t', it.id)} title={it.t} aria-label={it.t + (tag ? ', ' + tag : '') + (done ? ', done' : '')}>
              {tag && <span className={[s.tTag, s['tag_' + it.type]].join(' ')}>{tag}</span>}
              <span className={s.chipText}>{it.t}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

// A resource on the resources map: it fans out into the topics it teaches.
const ResourceNode = memo(({ data }) => {
  const { idx, progress, openItem } = useContext(CanvasContext);
  const r = idx.resById.get(data.res);
  const done = resourceDone(progress, r);
  const units = resourceUnits(idx, progress, r); // read-only here; ticking is in the table and the detail
  const cost = costLabel(r);
  return (
    <div className={s.resWrap} style={{ width: data.w }}>
      <Handles />
      <button type="button" className={[s.resNode, done ? s.resNodeDone : ''].join(' ')} onClick={() => openItem('r', r.id)}>
        <span className={s.resKind}>{r.type} · {cost}{done ? ' · completed' : ''}</span>
        <span className={s.resTitle}>{r.title}</span>
        <span className={s.resMeta}>{r.provider} · teaches {data.count} topic{data.count === 1 ? '' : 's'} · {units.done} of {units.total} done</span>
        {data.group && <span className={s.resMeta}>No order among these</span>}
      </button>
    </div>
  );
});

const PROJECT_NAMES = { 'in-progress': 'In progress', delivered: 'Delivered', validated: 'Validated' };
// A project checkpoint on the main map. State comes from effective completion (projectState).
const ProjectNode = memo(({ data }) => {
  const { idx, progress, openItem, filtering, rel } = useContext(CanvasContext);
  const p = idx.projById.get(data.id);
  const ps = projectStatusOf(progress, p.id);
  const missing = missingPrereqs(idx, progress, p.id);
  const state = projectState(idx, progress, p.id);
  const held = state === 'held';
  const locked = state === 'locked';
  const counts = state === 'counts';
  const stateText = held ? 'Done — waiting on prerequisites' : locked ? `Unlocks when ${missing.length} prerequisite${missing.length === 1 ? ' is' : 's are'} met` : PROJECT_NAMES[ps] || 'Ready to start';
  return (
    <div className={`${s.projectWrap} ${(filtering || rel) ? s.dimSoft : ''}`} style={{ width: data.w }}>
      <Handles />
      <button type="button" className={[s.project, locked || held ? s.projectLocked : '', held ? s.projectHeld : '', counts ? s.projectDone : ''].join(' ')} onClick={() => openItem('p', p.id)}
        aria-label={`Project ${p.id.slice(1)} checkpoint: ${p.name}. ${stateText}.`}>
        <span className={s.diamond} aria-hidden="true"><span>{counts ? <Glyph state="done" size={14} /> : held ? <Glyph state="held" size={14} /> : locked ? <Glyph state="locked" size={14} /> : p.id.slice(1)}</span></span>
        <span className={s.projectText}>
          <span className={s.projectTag}>Checkpoint · P{p.id.slice(1)} · {p.hours} h</span>
          <span className={s.projectName}>{p.name}</span>
          <span className={s.projectState}>{stateText}</span>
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
      <span className={s.msBadge}>{data.badge || 'Destination'}</span>
      <h3 className={s.msName}>{data.title || idx.meta.destination}</h3>
      <p className={s.msFocus}>{data.text || idx.meta.principle}</p>
    </div>
  );
});

export const nodeTypes = { milestone: MilestoneNode, topic: TopicNode, comp: CompNode, tnode: TNode, tcluster: TCluster, resource: ResourceNode, project: ProjectNode, destination: DestinationNode };
