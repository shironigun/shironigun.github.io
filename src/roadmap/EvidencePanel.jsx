import { EXIT_TITLE, LABELS, phaseAnchor } from './evidenceModel';
import v from './Views.module.css';

// "Why?" panels (Batch 6a): native disclosure widgets, so they work from the keyboard and at phone width with no state. They draw
// rows that evidenceModel.js decided; a row with no recorded reason shows its label, styled apart from a documented one.
export function PrereqWhy({ rows, title, titleOf, kind }) {
  if (!rows.length) return null;
  return (
    <details className={v.why} data-why-kind={kind}>
      <summary>{title}</summary>
      <ul className={v.whyList}>
        {rows.map((r) => (
          <li key={r.id} data-why={r.id} className={r.state === 'documented' ? v.whyRow : `${v.whyRow} ${v.whyNone}`}>
            <p className={v.whyHead}><strong>{r.id}</strong> {titleOf(r.id)}</p>
            {r.state === 'documented' && kind === 'required' && <p>{r.typeLabel}. {r.whatBreaks}{r.confidence ? <span className={v.muted}> Confidence: {r.confidence}.</span> : null}</p>}
            {r.state === 'documented' && kind === 'recommended' && <p>{r.benefit}{r.confidence ? <span className={v.muted}> Confidence: {r.confidence}.</span> : null}</p>}
            {r.state !== 'documented' && <p>{r.empty}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}

const Sources = ({ list }) => (list.length ? <p className={v.muted}>Sources: {list.map((s, i) => <span key={s.id}>{i ? ', ' : ''}{s.id} ({s.level || LABELS.notRecorded})</span>)}.</p> : null);

// Recorded wording, shown as recorded: what a phase leaves you able to do, and what a layer does not claim.
export function ExitList({ list }) {
  if (!list?.length) return null;
  return (<><p className={v.whyHead}><strong>{EXIT_TITLE}</strong></p><ul className={v.whyItems}>{list.map((x) => <li key={x}>{x}</li>)}</ul></>);
}
export const DoesNotClaim = ({ list }) => (list?.length ? <p className={v.muted}>Does not claim: {list.join('; ')}.</p> : null);

export function MethodLink({ go, anchor }) {
  return <p><button type="button" className={v.linkBtn} onClick={() => go({ view: 'method', open: null, anchor: anchor || null }, true)}>How this roadmap is ordered</button></p>;
}

export function PhaseWhy({ phase, layer, go }) {
  if (!phase && !layer) return null;
  return (
    <details className={v.why} data-why-kind="phase">
      <summary>Why this phase and layer?</summary>
      {phase && (
        <div className={v.whyBody} data-why={`phase-${phase.id}`}>
          <p className={v.whyHead}><strong>Phase {phase.id}</strong> · {phase.decisionLabel}{phase.confidence ? ` · confidence ${phase.confidence}` : ''}</p>
          {phase.objective && <p>{phase.objective}</p>}
          {phase.whyHere && <p>{phase.whyHere}</p>}
          <ExitList list={phase.exitCapabilities} />
          {phase.wouldChangeIf && <p className={v.muted}>Would change if: {phase.wouldChangeIf}</p>}
          <Sources list={phase.sources} />
        </div>
      )}
      {layer && (
        <div className={v.whyBody} data-why={`layer-${layer.id}`}>
          <p className={v.whyHead}><strong>Layer {layer.id}: {layer.name}</strong></p>
          {layer.why && <p>{layer.why}</p>}
          <DoesNotClaim list={layer.doesNotClaim} />
          <Sources list={layer.sources} />
        </div>
      )}
      <MethodLink go={go} anchor={phase ? phaseAnchor(phase.id) : null} />
    </details>
  );
}

export function ResourceWhy({ why }) {
  return (
    <>
      <p>{why.why || LABELS.noReason}</p>
      <dl className={v.whyFacts} data-why={why.id}>
        <div><dt>Source</dt><dd>{why.source ? <a href={why.source} target="_blank" rel="noreferrer">{why.source}</a> : LABELS.notRecorded}</dd></div>
        <div><dt>Verified</dt><dd>{why.verifiedLabel}</dd></div>
        {why.status && <div><dt>Status</dt><dd>{why.status}</dd></div>}
      </dl>
    </>
  );
}
