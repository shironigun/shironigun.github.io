import { evidenceData } from './data';
import { useEffect } from 'react';
import { methodPage, phaseAnchor } from './evidenceModel';
import { DoesNotClaim, ExitList } from './EvidencePanel';
import v from './Views.module.css';

const Sources = ({ list }) => (list.length ? <p className={v.muted}>Sources: {list.map((s, i) => <span key={s.id}>{i ? ', ' : ''}{s.id} ({s.level})</span>)}.</p> : null);

// "How this roadmap is ordered" (Batch 6a): a static, read-only page built only from what the data records. It says where the
// records stop, and it links to nothing else in the evidence work.
export default function MethodView({ ctx, anchor = null }) {
  const { idx, go } = ctx;
  // Arriving from a phase's "Why this phase?": bring that phase into view and give it focus.
  useEffect(() => { const el = anchor && document.getElementById(anchor); if (el) { el.scrollIntoView?.({ block: 'start' }); el.focus?.({ preventScroll: true }); } }, [anchor]);
  const m = methodPage(evidenceData, idx);
  return (
    <div className={v.page}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>How this roadmap is ordered</h1>
          <p className={v.pageSub}>What is recorded, what backs it, and where the records stop.</p>
        </div>
        <button type="button" className={v.linkBtn} onClick={() => go({ view: 'today' }, true)}>Back to Overview</button>
      </header>
      <section aria-labelledby="m-sum">
        <h2 id="m-sum" className={v.h3}>What is in the record</h2>
        <ul className={v.whyList}>{m.summary.map((x) => <li key={x.key}>{x.text}</li>)}</ul>
        <p className={v.muted}>{m.judgementNote}</p>
      </section>
      <section aria-labelledby="m-layers">
        <h2 id="m-layers" className={v.h3}>Layers</h2>
        {m.layers.map((l) => (
          <div key={l.id} className={v.whyBody} data-why={`layer-${l.id}`}>
            <p className={v.whyHead}><strong>Layer {l.id}: {l.name}</strong>{l.parallelGroup ? ' · runs in parallel with its pair' : ''}</p>
            {l.why && <p>{l.why}</p>}
            <DoesNotClaim list={l.doesNotClaim} />
            <Sources list={l.sources} />
          </div>
        ))}
      </section>
      <section aria-labelledby="m-phases">
        <h2 id="m-phases" className={v.h3}>Phases</h2>
        {m.phases.map((p) => (
          <div key={p.id} id={phaseAnchor(p.id)} tabIndex={-1} className={v.whyBody} data-why={`phase-${p.id}`}>
            <p className={v.whyHead}><strong>Phase {p.id}</strong> · {p.decisionLabel}{p.confidence ? ` · confidence ${p.confidence}` : ''}</p>
            {p.objective && <p>{p.objective}</p>}
            {p.whyHere && <p>{p.whyHere}</p>}
            <ExitList list={p.exitCapabilities} />
            {p.wouldChangeIf && <p className={v.muted}>Would change if: {p.wouldChangeIf}</p>}
            <Sources list={p.sources} />
          </div>
        ))}
      </section>
      <section aria-labelledby="m-src">
        <h2 id="m-src" className={v.h3}>Sources</h2>
        <p className={v.muted}>{m.sourceNote}</p>
        {m.sources.map((s) => (
          <div key={s.id} className={v.whyBody} data-why={s.id}>
            <p className={v.whyHead}><strong>{s.id}</strong> · {s.level || 'No level recorded'} · {s.verificationLabel} · {s.checked}</p>
            <p>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</p>
            {s.scope && <p className={v.muted}>Scope: {s.scope}</p>}
          </div>
        ))}
      </section>
      <section aria-labelledby="m-lim">
        <h2 id="m-lim" className={v.h3}>Where the record stops</h2>
        <ul className={v.whyList}>{m.limits.map((x) => <li key={x.key} className={`${v.whyRow} ${v.whyNone}`}>{x.text}</li>)}</ul>
      </section>
    </div>
  );
}
