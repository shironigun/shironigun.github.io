import { useEffect, useMemo, useRef } from 'react';
import { ExternalIcon } from '../components/Icons';
import { rank, stateOf, statusOf, textKey, weight } from './logic';
import { prevRung, rungHours, rungRequirements } from './ladder';
import { update } from './store';
import { LEVEL_NAME, PILLAR_ORDER, PILLAR_SHORT } from './ui';
import { Checkbox } from './controls';
import { Glyph } from './canvas/nodes';
import v from './Views.module.css';
import l from './Ladder.module.css';

const done = (progress, id) => rank(statusOf(progress, id)) >= rank('demonstrated');

export function readiness(idx, progress, ladder, rung) {
  const reqs = rungRequirements(idx.competencies, rung);
  const met = reqs.filter((x) => done(progress, x.c.id)).length;
  const score = reqs.reduce((a, x) => a + weight(statusOf(progress, x.c.id)), 0);
  const checks = progress.ladder?.show?.[rung.id] || {};
  const shown = rung.show.filter((s) => checks[textKey(s)]).length;
  return { reqs, met, pct: reqs.length ? score / reqs.length : 0, shown, hours: rungHours(reqs) };
}

// What a rung adds over the one below it: new competencies, or a higher level than before.
function gapFrom(idx, rung, prev) {
  const before = new Map(prev ? rungRequirements(idx.competencies, prev).map((x) => [x.c.id, x.level]) : []);
  return rungRequirements(idx.competencies, rung)
    .filter((x) => (before.get(x.c.id) || 0) < x.level)
    .map((x) => ({ ...x, from: before.get(x.c.id) || 0 }));
}

function ReqList({ ctx, list, showFrom }) {
  const { idx, progress, openItem } = ctx;
  const groups = PILLAR_ORDER.map((p) => ({ p, items: list.filter((x) => x.c.pillar === p) })).filter((g) => g.items.length);
  return (
    <div className={l.reqGroups}>
      {groups.map((g) => (
        <div key={g.p} className={`${l.reqGroup} ${v[`p_${g.p}`]}`}>
          <p className={l.reqPillar}><span className={v.pillarDot} aria-hidden="true" />{PILLAR_SHORT[g.p]} <span className={v.count}>{g.items.filter((x) => done(progress, x.c.id)).length}/{g.items.length}</span></p>
          <ul className={l.reqList}>
            {g.items.map(({ c, level, from }) => (
              <li key={c.id}>
                <button type="button" className={l.reqItem} onClick={() => openItem('c', c.id)}>
                  <Glyph state={stateOf(idx, progress, c.id)} />
                  <span className={v.idChip}>{c.id}</span>
                  <span className={l.reqTitle}>{c.title}{c.leadership && <span className={l.newTag}>New</span>}</span>
                  <span className={l.lvl} title={`Needed at level ${level}, ${LEVEL_NAME[level]}`}>{showFrom && from ? `L${from}→` : ''}L{level}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function RungCard({ ctx, ladder, rung, selected, onSelect }) {
  const { idx, progress } = ctx;
  const r = readiness(idx, progress, ladder, rung);
  const target = progress.ladder?.target === rung.id;
  return (
    <button type="button" className={`${l.rung} ${l[`t_${rung.track}`]} ${selected ? l.rungOn : ''}`} aria-pressed={selected} onClick={() => onSelect(rung.id)} style={{ gridArea: rung.id }}>
      <span className={l.rungTop}>
        <span className={l.rungN} aria-hidden="true">{rung.n}</span>
        <span className={l.rungTrack}>{ladder.tracks.find((t) => t.id === rung.track).name}</span>
        {rung.outlook && <span className={l.outlookTag}>{rung.outlook.tag}</span>}
        {target && <span className={l.targetTag}>Your target</span>}
      </span>
      <span className={l.rungTitle}>{rung.title}</span>
      <span className={l.rungAlso}>{rung.also.join(' · ')}</span>
      <span className={l.meter} aria-hidden="true"><span style={{ width: `${Math.round(r.pct * 100)}%` }} /></span>
      <span className={l.rungStat}>{rung.yoe.split(',')[0]} · Learn {r.met}/{r.reqs.length} · Show {r.shown}/{rung.show.length}</span>
    </button>
  );
}

export default function LadderView({ ctx, rungId }) {
  const { idx, progress, go, ladder } = ctx;
  const rung = ladder.rungs.find((r) => r.id === rungId) || ladder.rungs.find((r) => r.id === progress.ladder?.target) || ladder.rungs[0];
  const prev = prevRung(ladder, rung);
  const r = readiness(idx, progress, ladder, rung);
  const gap = useMemo(() => gapFrom(idx, rung, prev), [idx, rung, prev]);
  const checks = progress.ladder?.show?.[rung.id] || {};
  const isTarget = progress.ladder?.target === rung.id;
  const select = (id) => go({ view: 'ladder', rung: id }, false);
  const gapLeft = gap.filter((x) => !done(progress, x.c.id)).length;
  const stripRef = useRef(null);
  // On phones the rungs are a horizontal strip: keep the chosen one in view.
  useEffect(() => {
    const el = stripRef.current?.querySelector('[aria-pressed="true"]');
    if (el && stripRef.current.scrollWidth > stripRef.current.clientWidth) stripRef.current.scrollTo({ left: el.offsetLeft - 16, behavior: 'auto' });
  }, [rung.id]);

  const tick = (item, on) => update((d) => {
    d.ladder ||= { target: null, show: {} };
    const k = textKey(item);
    const cur = { ...(d.ladder.show[rung.id] || {}) };
    if (on) cur[k] = true; else delete cur[k];
    if (Object.keys(cur).length) d.ladder.show[rung.id] = cur; else delete d.ladder.show[rung.id];
  });
  const setTarget = () => update((d) => { d.ladder ||= { target: null, show: {} }; d.ladder.target = isTarget ? null : rung.id; }, { toast: isTarget ? 'Target cleared.' : `Target set: ${rung.title}.` });

  return (
    <div className={v.page}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>{ladder.meta.title}</h1>
          <p className={v.pageSub}>{ladder.meta.statement}</p>
        </div>
      </header>

      <div className={l.layout}>
        <nav ref={stripRef} className={l.ladder} aria-label="Rungs, highest first">
          {[...ladder.rungs].sort((a, b) => b.n - a.n).map((x) => <RungCard key={x.id} ctx={ctx} ladder={ladder} rung={x} selected={x.id === rung.id} onSelect={select} />)}
          <span className={l.fork} aria-hidden="true">Tracks fork after Senior</span>
        </nav>

        <section className={l.detail} aria-labelledby="rung-title">
          <div className={l.detailHead}>
            <p className={v.crumb}>Rung {rung.n} · {ladder.tracks.find((t) => t.id === rung.track).name}</p>
            <h2 id="rung-title" className={l.detailTitle}>{rung.title}</h2>
            <p className={l.alsoLabel}>Also titled</p>
            <ul className={l.also}>{rung.also.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className={l.headActions}>
              <button type="button" className={isTarget ? v.btnSecondary : v.btnPrimary} onClick={setTarget}>{isTarget ? 'Clear my target' : 'Set as my target'}</button>
              <span className={v.headMeta}>Learn {r.met} of {r.reqs.length} demonstrated · about {r.hours} h in all</span>
            </div>
          </div>

          <dl className={l.facts}>
            <div><dt>Experience</dt><dd>{rung.yoe}</dd></div>
            <div><dt>Owns</dt><dd>{rung.owns}</dd></div>
            <div><dt>To move up</dt><dd>{rung.gate}</dd></div>
          </dl>

          <div className={l.codes}>
            <p className={l.alsoLabel}>Commonly mapped levels</p>
            <ul>{Object.entries(rung.codes).map(([co, code]) => <li key={co}><span>{co}</span><strong>{code}</strong></li>)}</ul>
          </div>
          {rung.outlook && <p className={l.outlook}><strong>{rung.outlook.tag}.</strong> {rung.outlook.text}</p>}
          {rung.note && <p className={v.muted}>{rung.note}</p>}

          <div className={l.halves}>
            <section className={l.half} aria-labelledby="h-show">
              <h3 id="h-show" className={v.h2}>Show at work <span className={v.count}>{r.shown}/{rung.show.length}</span></h3>
              <p className={v.muted}>What promotions at this rung are decided on. Tick what you can point to.</p>
              <ul className={l.showList}>
                {rung.show.map((s) => (
                  <li key={s}><Checkbox checked={Boolean(checks[textKey(s)])} onChange={(on) => tick(s, on)}>{s}</Checkbox></li>
                ))}
              </ul>
            </section>

            <section className={l.half} aria-labelledby="h-gap">
              <h3 id="h-gap" className={v.h2}>{prev ? `New since ${prev.title}` : 'What to learn'} <span className={v.count}>{gap.length - gapLeft}/{gap.length}</span></h3>
              <p className={v.muted}>{prev ? 'Competencies this rung adds, or asks at a higher level than the rung below.' : 'Everything this rung asks of the roadmap.'}</p>
              {gap.length ? <ReqList ctx={ctx} list={gap} showFrom /> : <p className={v.muted}>Nothing new to learn: this rung is decided by what you show.</p>}
            </section>
          </div>

          {prev && (
            <details className={l.more}>
              <summary>Everything this rung asks of the roadmap ({r.reqs.length} competencies)</summary>
              <ReqList ctx={ctx} list={r.reqs} />
            </details>
          )}

          <details className={l.more}>
            <summary>How to read this ladder, and sources</summary>
            <ul className={v.list}>{ladder.meta.caveats.map((c) => <li key={c}>{c}</li>)}<li>{ladder.meta.counting}</li></ul>
            <p className={l.alsoLabel}>Sources (accessed {new Date(ladder.meta.researched).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })})</p>
            <ul className={l.sources}>{ladder.meta.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label} <ExternalIcon className={v.ext} /></a></li>)}</ul>
          </details>
        </section>
      </div>
    </div>
  );
}
