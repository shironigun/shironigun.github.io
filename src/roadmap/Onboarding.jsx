import { useEffect, useRef, useState } from 'react';
import { nextUp } from './tabModel';
import { update, exportProgress } from './store';
import { PILLAR_ORDER, pillarName } from './ui';
import { Checkbox, Segmented } from './controls';
import v from './Views.module.css';

const BASE = [{ value: '0', label: 'New' }, { value: '1', label: 'Some' }, { value: '2', label: 'Confident' }];

// First-run setup: how it works, weekly time, an optional starting point per pillar, first focus.
export default function Onboarding({ ctx, onDone }) {
  const { idx, progress } = ctx;
  const [step, setStep] = useState(0);
  const [hours, setHours] = useState(progress.meta.weeklyHours || 15);
  const [base, setBase] = useState(() => Object.fromEntries(PILLAR_ORDER.map((p) => [p, String(progress.pillarBaseline[p] ?? 0)])));
  // The same recommendation as Overview: the next ready item, then the next two. Nothing is offered when only an unordered group is ready.
  const nu = nextUp(idx, progress);
  const recs = (nu.primary ? [nu.primary, ...nu.then] : []).map((p) => idx.byId.get(p.id));
  const [pick, setPick] = useState(() => recs.map((c) => c.id));
  const box = useRef(null);
  const heading = useRef(null);

  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    const trap = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(); }
      if (e.key !== 'Tab' || !box.current) return;
      const items = box.current.querySelectorAll('button:not([disabled]), input, [tabindex="0"]');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => document.removeEventListener('keydown', trap);
  });

  const weeksTotal = Math.round(idx.meta.hours / hours);
  const finishDate = new Date(Date.now() + weeksTotal * 7 * 86400000).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  function finish(save = true) {
    update((d) => {
      d.meta.onboarded = true;
      if (save) {
        d.meta.weeklyHours = hours;
        for (const p of PILLAR_ORDER) d.pillarBaseline[p] = Number(base[p]);
        if (pick.length) d.focus = pick.slice(0, 3);
      }
    });
    onDone();
  }

  const steps = [
    {
      title: 'Your AI Product Leadership roadmap',
      body: (
        <>
          <p>Six phases and {idx.competencies.length} competencies across four pillars, product, applied AI, evaluation and governance, plus shared foundations.</p>
          <p><button type="button" className={v.linkBtn} onClick={() => { finish(false); ctx.go({ view: 'method', open: null }, true); }}>How this roadmap is ordered</button></p>
          <ul className={v.list}>
            <li>You progress by <strong>demonstrating</strong>: learn, do the exercise, meet every criterion, record evidence.</li>
            <li>Finishing a course never counts on its own.</li>
            <li>Keep up to three competencies in focus. Overview shows the next step for each.</li>
            <li>The <strong>Ladder</strong> maps it to real job levels, Associate PM to VP: what each rung asks you to learn here and to show at work.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Your time',
      body: (
        <>
          <label className={v.rangeField}>
            <span>Hours a week: <strong>{hours}</strong></span>
            <input type="range" min="5" max="30" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          </label>
          <p className={v.muted}>At {hours} hours a week the whole roadmap, about {idx.meta.hours.toLocaleString()} hours, takes roughly {Math.round(weeksTotal / 52 * 10) / 10} years, finishing around {finishDate}. Today compares each week with this target.</p>
        </>
      ),
    },
    {
      title: 'Where you start',
      body: (
        <>
          <p className={v.muted}>Optional. Pillars you mark Confident get a fast-track hint: go straight to the exercise and use the reading only to fill gaps.</p>
          <div className={v.baseGrid}>
            {PILLAR_ORDER.map((p) => (
              <Segmented key={p} label={pillarName(idx, p)} value={base[p]} onChange={(val) => setBase({ ...base, [p]: val })} options={BASE} />
            ))}
          </div>
        </>
      ),
    },
    {
      title: 'Pick your first focus',
      body: (
        <>
          <ul className={v.checklist}>
            {recs.map((c) => (
              <li key={c.id}>
                <Checkbox checked={pick.includes(c.id)} onChange={(on) => setPick(on ? [...pick, c.id].slice(0, 3) : pick.filter((x) => x !== c.id))}>
                  <strong>{c.title}</strong> <span className={v.muted}>· {c.id} · about {c.hours} h</span>
                </Checkbox>
              </li>
            ))}
          </ul>
          <div className={v.noteBox}>
            <p>Your progress is saved only in this browser. Export a backup now and then from the Backup menu.</p>
            <button type="button" className={v.btnGhost} onClick={() => exportProgress()}>Export a backup now</button>
          </div>
        </>
      ),
    },
  ];
  const cur = steps[step];

  return (
    <div className={v.modalWrap}>
      <div className={v.scrim} aria-hidden="true" />
      <div className={v.onboard} role="dialog" aria-modal="true" aria-labelledby="ob-title" ref={box}>
        <p className={v.obStep}>Step {step + 1} of {steps.length}</p>
        <h2 id="ob-title" className={v.obTitle} tabIndex={-1} ref={heading}>{cur.title}</h2>
        <div className={v.obBody}>{cur.body}</div>
        <div className={v.obActions}>
          <button type="button" className={v.btnGhost} onClick={() => finish(false)}>Skip setup</button>
          <span className={v.obDots} aria-hidden="true">{steps.map((_, i) => <span key={i} className={i === step ? v.dotOn : ''} />)}</span>
          {step > 0 && <button type="button" className={v.btnSecondary} onClick={() => setStep(step - 1)}>Back</button>}
          {step < steps.length - 1
            ? <button type="button" className={v.btnPrimary} onClick={() => setStep(step + 1)}>Next</button>
            : <button type="button" className={v.btnPrimary} onClick={() => finish(true)}>Start</button>}
        </div>
      </div>
    </div>
  );
}
