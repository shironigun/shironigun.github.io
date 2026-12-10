import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ExternalFilledIcon } from '../components/Icons';

// A filled arrowhead, for hints that point at the tree.
const ArrowFilled = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M2 7.2h7.6L6.8 4.4 8 3.2l5 4.8-5 4.8-1.2-1.2 2.8-2.8H2z" /></svg>;
import { effectiveStatus, effectivelyDemonstrated, stateOf, textKey, weight } from './logic';
import { prevRung, rungHours, rungRequirements } from './ladder';
import { update } from './store';
import { LEVEL_NAME, PILLAR_ORDER, PILLAR_SHORT } from './ui';
import { Checkbox, Segmented } from './controls';
import RungMap from './canvas/RungMap';
import cs from './canvas/Canvas.module.css';
import { Glyph } from './canvas/nodes';
import v from './Views.module.css';
import l from './Ladder.module.css';

// Valid completion only: a held competency (done before its chain) does not count towards a rung.
const done = (idx, progress, id) => effectivelyDemonstrated(idx, progress, id);

export function readiness(idx, progress, ladder, rung) {
  const reqs = rungRequirements(idx.competencies, rung);
  const met = reqs.filter((x) => done(idx, progress, x.c.id)).length;
  const score = reqs.reduce((a, x) => a + weight(effectiveStatus(idx, progress, x.c.id)), 0);
  const checks = progress.ladder?.show?.[rung.id] || {};
  const shown = rung.show.filter((s) => checks[textKey(s)]).length;
  return { reqs, met, pct: reqs.length ? score / reqs.length : 0, shown, hours: rungHours(reqs) };
}

// Where you stand: a rung is reached when every competency it asks is Demonstrated and every Show item
// is ticked, and the rung below it is reached too. Your level is the highest rung reached; on the forked
// rungs both tracks can be reached at once. Next: the lowest rung not reached whose rung below is,
// preferring the track of your target.
export function standing(idx, progress, ladder) {
  const memo = new Map();
  const reached = (rung) => {
    if (!memo.has(rung.id)) {
      const r = readiness(idx, progress, ladder, rung);
      const below = prevRung(ladder, rung);
      memo.set(rung.id, r.met === r.reqs.length && r.shown === rung.show.length && (!below || reached(below)));
    }
    return memo.get(rung.id);
  };
  const top = Math.max(0, ...ladder.rungs.filter(reached).map((x) => x.n));
  const current = ladder.rungs.filter((x) => x.n === top && reached(x));
  const targetTrack = ladder.rungs.find((x) => x.id === progress.ladder?.target)?.track;
  const open = ladder.rungs.filter((x) => !reached(x) && (!prevRung(ladder, x) || reached(prevRung(ladder, x))))
    .sort((a, b) => a.n - b.n || (b.track === targetTrack) - (a.track === targetTrack));
  const next = open[0] || null;
  const nr = next && readiness(idx, progress, ladder, next);
  return { reached: new Set(ladder.rungs.filter(reached).map((x) => x.id)), current, next, learnLeft: nr ? nr.reqs.length - nr.met : 0, showLeft: nr ? next.show.length - nr.shown : 0 };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const signed = (n) => (n > 0 ? `+${n}` : String(n));

function WefSkills({ ladder, rung }) {
  const w = ladder.meta.wef;
  if (!w || !rung.wef) return null;
  return (
    <section className={l.wef} aria-labelledby="h-wef">
      <h3 id="h-wef" className={v.h2}>What the World Economic Forum says</h3>
      <p className={l.wefText}>{rung.wef.text}</p>
      <div className={l.wefTableWrap}>
        <table className={l.wefTable}>
          <thead>
            <tr><th scope="col">Skill</th><th scope="col">Core in 2027</th><th scope="col">Rising to 2032</th><th scope="col">Hard to hire</th></tr>
          </thead>
          <tbody>
            {rung.wef.skills.map((k) => {
              const s = w.skills[k];
              return <tr key={k}><th scope="row">{s.name}</th><td>{s.core}%</td><td>{signed(s.net)} pts</td><td>{s.hard}%</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      <p className={l.wefNote}>{w.figures} {w.caveat} Source: <a href={w.url} target="_blank" rel="noreferrer">{w.source} <ExternalFilledIcon className={v.ext} /></a></p>
    </section>
  );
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
          <p className={l.reqPillar}><span className={v.pillarDot} aria-hidden="true" />{PILLAR_SHORT[g.p]} <span className={v.count}>{g.items.filter((x) => done(idx, progress, x.c.id)).length}/{g.items.length}</span></p>
          <ul className={l.reqList}>
            {g.items.map(({ c, level, from }) => (
              <li key={c.id}>
                <button type="button" className={l.reqItem} onClick={() => openItem('c', c.id)}>
                  <Glyph state={stateOf(idx, progress, c.id)} filled />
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

// A rung on the career map: everything the old rung card showed, as a node of the map.
function RungNode({ ctx, ladder, rung, onSelect, here, next, reached, picked, nodeRef }) {
  const { idx, progress } = ctx;
  const r = readiness(idx, progress, ladder, rung);
  const target = progress.ladder?.target === rung.id;
  const track = ladder.tracks.find((t) => t.id === rung.track).name;
  return (
    <button
      ref={nodeRef}
      type="button"
      className={[l.node, l[`t_${rung.track}`], here ? l.nodeHere : '', next ? l.nodeNext : '', reached ? l.nodeReached : '', picked ? l.nodePicked : ''].join(' ')}
      aria-pressed={picked}
      style={{ gridArea: rung.id }}
      onClick={() => onSelect(rung.id)}
      aria-label={`Rung ${rung.n}, ${track}: ${rung.title}. ${here ? 'You are here. ' : ''}${next ? 'Working towards. ' : ''}${target ? 'Your target. ' : ''}Learn ${r.met} of ${r.reqs.length} demonstrated, show ${r.shown} of ${rung.show.length}. Show its details.`}
    >
      <span className={l.nodeTop}>
        <span className={l.nodeN}>Rung {rung.n}</span>
        <span className={l.nodeTrack}>{track}</span>
        <span className={l.nodeTags}>
          {rung.outlook && <span className={l.outlookTag}>{rung.outlook.tag}</span>}
          {here && <span className={l.hereTag}>You are here</span>}
          {next && <span className={l.nextTag}>Working towards</span>}
          {target && <span className={l.targetTag}>Your target</span>}
        </span>
      </span>
      <span className={l.nodeTitle}>{rung.title}</span>
      <span className={l.nodeAlso}>{rung.also.join(' · ')}</span>
      <span className={l.nodeOwns}>{rung.owns}</span>
      <span className={l.meter} aria-hidden="true"><span style={{ width: `${Math.round(r.pct * 100)}%` }} /></span>
      <span className={l.nodeStat}>{rung.yoe.split(',')[0]} · Learn {r.met}/{r.reqs.length} · Show {r.shown}/{rung.show.length}</span>
    </button>
  );
}

// A rounded right-angle line from the bottom of one node to the top of the next.
function link(a, b) {
  if (Math.abs(a.x - b.x) < 2) return `M${a.x} ${a.y}V${b.y}`;
  const mid = (a.y + b.y) / 2;
  const r = Math.min(14, Math.abs(b.x - a.x) / 2, (b.y - a.y) / 2);
  const dx = b.x > a.x ? 1 : -1;
  return `M${a.x} ${a.y}V${mid - r}Q${a.x} ${mid} ${a.x + dx * r} ${mid}H${b.x - dx * r}Q${b.x} ${mid} ${b.x} ${mid + r}V${b.y}`;
}

// The career map: roadmap.sh style, read top to bottom from the first rung. Your level opens the spine like a
// phase milestone; the shared rungs follow, then the spine forks into the management and individual tracks.
function CareerMap({ ctx, st, open, picked }) {
  const { ladder } = ctx;
  const box = useRef(null);
  const refs = useRef({});
  const [paths, setPaths] = useState([]);
  const reached = st.reached;
  const hereIds = new Set(st.current.map((x) => x.id));
  const byTrack = (t) => ladder.rungs.filter((x) => x.track === t).sort((a, b) => a.n - b.n);
  const spine = byTrack('spine');
  const forks = ladder.tracks.filter((t) => t.id !== 'spine').map((t) => ({ t, rungs: byTrack(t.id) }));
  const trackOf = Object.fromEntries(ladder.tracks.map((t) => [t.id, t]));

  // The lines, as [from, to, done]: a line turns blue once the rung it leads to is reached.
  const linkList = (() => {
    const out = [['start', 'hub-spine', reached.has(spine[0]?.id)]];
    let last = 'hub-spine';
    for (const x of spine) { out.push([last, x.id, reached.has(x.id)]); last = x.id; }
    out.push([last, 'fork', forks.some((f) => reached.has(f.rungs[0]?.id))]);
    for (const f of forks) {
      out.push(['fork', `hub-${f.t.id}`, reached.has(f.rungs[0]?.id)]);
      let prev = `hub-${f.t.id}`;
      for (const x of f.rungs) { out.push([prev, x.id, reached.has(x.id)]); prev = x.id; }
    }
    return out;
  })();
  // Keyed on the lines themselves, so they are measured again only when one changes (not on every render).
  const linksKey = JSON.stringify(linkList);
  const links = useMemo(() => JSON.parse(linksKey), [linksKey]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const draw = () => {
      const o = el.getBoundingClientRect();
      const at = (id, end) => {
        const n = refs.current[id]?.getBoundingClientRect();
        return n && { x: n.left - o.left + n.width / 2, y: (end ? n.top : n.bottom) - o.top };
      };
      setPaths(links.map(([a, b, d]) => ({ key: `${a}-${b}`, d: (() => { const p = at(a, false); const q = at(b, true); return p && q ? link(p, q) : ''; })(), done: d })));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [links]);

  const set = (id) => (n) => { refs.current[id] = n; };
  const areas = [
    "'start start'", "'hub-spine hub-spine'", ...spine.map((x) => `'${x.id} ${x.id}'`), "'fork fork'",
    `'${forks.map((f) => `hub-${f.t.id}`).join(' ')}'`,
    ...Array.from({ length: Math.max(...forks.map((f) => f.rungs.length)) }, (_, i) => `'${forks.map((f) => f.rungs[i]?.id || '.').join(' ')}'`),
  ].join(' ');
  const left = [st.learnLeft && `${plural(st.learnLeft, 'competency', 'competencies')} to demonstrate`, st.showLeft && `${plural(st.showLeft, 'evidence item', 'evidence items')} to tick`].filter(Boolean).join(', ');

  return (
    <div className={l.mapPanel}>
      <div ref={box} className={l.career} style={{ gridTemplateAreas: areas }}>
        <svg className={l.lines} aria-hidden="true">
          {paths.map((p) => p.d && <path key={p.key} d={p.d} className={p.done ? l.lineDone : l.line} />)}
        </svg>

        <section ref={set('start')} className={l.start} style={{ gridArea: 'start' }} aria-live="polite" aria-label="Where you stand">
          <span className={l.startBadge}>Your level</span>
          <p className={l.startName}>{st.current.length ? st.current.map((x) => x.title).join(' or ') : `Not yet at ${ladder.rungs[0].title}`}</p>
          {st.next && (
            <p className={l.startNext}>
              Working towards <button type="button" className={l.startLink} onClick={() => open(st.next.id)}>{st.next.title}</button>
              {left ? `: ${left}.` : ': complete once the rung below is.'}
            </p>
          )}
          <p className={l.startNote}>Based on your roadmap evidence: a rung counts when every competency it asks is Demonstrated and every Show at work item is ticked. Years of experience are not counted.</p>
        </section>

        <p ref={set('hub-spine')} className={`${l.hub} ${l.t_spine}`} style={{ gridArea: 'hub-spine' }}><strong>{trackOf.spine.name}</strong><span>{trackOf.spine.text}</span></p>
        {spine.map((x) => <RungNode key={x.id} ctx={ctx} ladder={ladder} rung={x} onSelect={open} here={hereIds.has(x.id)} next={st.next?.id === x.id} reached={reached.has(x.id)} picked={picked === x.id} nodeRef={set(x.id)} />)}
        <span ref={set('fork')} className={l.forkTag} style={{ gridArea: 'fork' }}>Tracks fork after {spine[spine.length - 1].title.replace(' AI Product Manager', '')}</span>
        {forks.map((f) => (
          <p key={f.t.id} ref={set(`hub-${f.t.id}`)} className={`${l.hub} ${l[`t_${f.t.id}`]}`} style={{ gridArea: `hub-${f.t.id}` }}><strong>{f.t.name}</strong><span>{f.t.text}</span></p>
        ))}
        {forks.flatMap((f) => f.rungs).map((x) => <RungNode key={x.id} ctx={ctx} ladder={ladder} rung={x} onSelect={open} here={hereIds.has(x.id)} next={st.next?.id === x.id} reached={reached.has(x.id)} picked={picked === x.id} nodeRef={set(x.id)} />)}
      </div>
      <p className={l.mapHint}>Select a rung to see its details beside the tree, then open its own map of the competencies it asks for.</p>
    </div>
  );
}

// The Ladder tab: the tree on the right and a panel on the left that shows the ladder's overview, or the
// rung picked in the tree. Each rung also has a page of its own: its map, or the list of what to learn.
export default function LadderView({ ctx, rungId, atId, states, currentPhase, selected }) {
  const rung = ctx.ladder.rungs.find((r) => r.id === rungId);
  return rung ? <RungPage ctx={ctx} rung={rung} states={states} currentPhase={currentPhase} selected={selected} /> : <LadderOverview ctx={ctx} atId={atId} />;
}

function LadderOverview({ ctx, atId }) {
  const { idx, progress, go, ladder } = ctx;
  const st = standing(idx, progress, ladder);
  const at = ladder.rungs.find((r) => r.id === atId) || null;
  const panel = useRef(null);
  const pick = (id) => go({ view: 'ladder', rung: null, at: id === atId ? null : id }, false);
  // A new pick starts the panel at its top; on a phone, where the panel sits above the tree, bring it into view.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const area = el.querySelector(`.${l.panelScroll}`);
    if (area) area.scrollTop = 0;
    if (atId && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }, [atId]);
  return (
    <div className={l.split}>
      <aside ref={panel} className={l.panel} aria-label={at ? `${at.title}: details` : 'About the career ladder'}>
        {at ? <RungPanel ctx={ctx} rung={at} onClose={() => pick(atId)} /> : <LadderGuide ctx={ctx} />}
      </aside>
      <div className={l.treeCol}>
        <CareerMap ctx={ctx} st={st} open={pick} picked={atId} />
      </div>
    </div>
  );
}

// The panel's default: what the ladder is, how to read the tree and the ladder, and where it comes from.
function LadderGuide({ ctx }) {
  const { ladder } = ctx;
  const kinds = [...new Set(ladder.meta.sources.map((s) => s.kind))];
  const host = (u) => new URL(u).hostname.replace(/^www\./, '');
  return (
    <div className={`${l.panelScroll} ${l.guide}`}>
      <header className={l.guideHead}>
        <p className={l.eyebrow}>Ladder</p>
        <h1 className={l.guideTitle}>{ladder.meta.title}</h1>
        <p className={l.guideLead}>{ladder.meta.statement}</p>
        <p className={l.guideTip}><ArrowFilled />Select a rung in the tree to see it here.</p>
      </header>

      <section className={l.guideBlock} aria-labelledby="g-tree">
        <h2 id="g-tree" className={l.guideH}>Reading the tree</h2>
        <ul className={l.keys}>
          <li><span className={`${l.keySwatch} ${l.keyHere}`} aria-hidden="true" />You are here: the highest rung your evidence reaches</li>
          <li><span className={`${l.keySwatch} ${l.keyNext}`} aria-hidden="true" />Working towards: the next rung up</li>
          <li><span className={`${l.keyLine} ${l.keyLineDone}`} aria-hidden="true" />Blue line: rungs you have reached</li>
          {ladder.tracks.map((t) => <li key={t.id}><span className={`${l.keyTrack} ${l[`t_${t.id}`]}`} aria-hidden="true" /><span><strong>{t.name}.</strong> {t.text}</span></li>)}
        </ul>
      </section>

      <section className={l.guideBlock} aria-labelledby="g-read">
        <h2 id="g-read" className={l.guideH}>How to read this ladder</h2>
        <ol className={l.notes}>
          {ladder.meta.caveats.map((c, i) => (
            <li key={c.title} className={l.note}>
              <span className={l.noteN} aria-hidden="true">{i + 1}</span>
              <div><p className={l.noteTitle}>{c.title}</p><p className={l.noteText}>{c.text}</p></div>
            </li>
          ))}
        </ol>
        <div className={l.countCard}>
          <p className={l.noteTitle}>When a competency counts</p>
          <p className={l.noteText}>{ladder.meta.counting}</p>
        </div>
      </section>

      <section className={l.guideBlock} aria-labelledby="g-src">
        <h2 id="g-src" className={l.guideH}>Sources <span className={l.guideMeta}>accessed {new Date(ladder.meta.researched).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span></h2>
        {kinds.map((k) => (
          <div key={k} className={l.srcGroup}>
            <p className={l.alsoLabel}>{k}</p>
            <ul className={l.srcList}>
              {ladder.meta.sources.filter((s) => s.kind === k).map((s) => (
                <li key={s.url}>
                  <a className={l.srcCard} href={s.url} target="_blank" rel="noreferrer">
                    <span className={l.srcName}>{s.label.replace(/ \([^)]*\)$/, '')}</span>
                    <span className={l.srcHost}>{host(s.url)}{s.accessed && ` · accessed ${new Date(s.accessed).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`} <ExternalFilledIcon className={v.ext} /></span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}

// A rung in the panel: everything about it except the competencies, which live on its own page.
function RungPanel({ ctx, rung, onClose }) {
  const x = useRung(ctx, rung);
  return (
    <>
      <div className={`${l.panelScroll} ${l.guide}`}>
        <div className={l.panelTop}>
          <button type="button" className={v.backLink} onClick={onClose}>← Ladder overview</button>
        </div>
        <RungExplain ctx={ctx} rung={rung} x={x} compact />
      </div>
      {/* The rung's next steps stay at the bottom of the panel, across its full width. */}
      <div className={l.panelActions}>
        <button type="button" className={v.btnPrimary} onClick={() => { x.setMode('map'); x.open(rung.id); }}>Open its map</button>
        <button type="button" className={v.btnSecondary} aria-pressed={x.isTarget} onClick={x.setTarget}>{x.isTarget ? 'Clear my target' : 'Set as my target'}</button>
      </div>
    </>
  );
}

// The rung's explanation: titles, target, facts, level codes, outlook, World Economic Forum skills, and Show at work.
function RungExplain({ ctx, rung, x, compact = false }) {
  const { ladder } = ctx;
  const { r } = x;
  return (
    <section className={`${l.detail} ${l.rungPage} ${l[`t_${rung.track}`]} ${compact ? l.compact : ''}`} aria-labelledby="rung-title">
      <div className={l.detailHead}>
        <p className={v.crumb}>Rung {rung.n} of {x.top} · {x.trackName(rung.track)}{x.here && <span className={`${l.hereTag} ${l.crumbTag}`}>You are here</span>}{x.isTarget && <span className={`${l.targetTag} ${l.crumbTag}`}>Your target</span>}</p>
        <h2 id="rung-title" className={l.detailTitle}>{rung.title}</h2>
        <p className={l.alsoLabel}>Also titled</p>
        <ul className={l.also}>{rung.also.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className={v.headMeta}>Learn {r.met} of {r.reqs.length} demonstrated · Show {r.shown} of {rung.show.length} ticked · about {r.hours} h in all</p>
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

      <WefSkills ladder={ladder} rung={rung} />

      <section className={l.half} aria-labelledby="h-show">
        <h3 id="h-show" className={v.h2}>Show at work <span className={v.count}>{r.shown}/{rung.show.length}</span></h3>
        <p className={v.muted}>What promotions at this rung are decided on. Tick what you can point to.</p>
        <ShowList rung={rung} x={x} />
      </section>
    </section>
  );
}

// Everything a rung page needs, shared by its Map and List views.
function useRung(ctx, rung) {
  const { idx, progress, go, ladder } = ctx;
  const prev = prevRung(ladder, rung);
  const above = ladder.rungs.filter((x) => prevRung(ladder, x)?.id === rung.id);
  const r = readiness(idx, progress, ladder, rung);
  const st = standing(idx, progress, ladder);
  const gap = useMemo(() => gapFrom(idx, rung, prev), [idx, rung, prev]);
  const isTarget = progress.ladder?.target === rung.id;
  const checks = progress.ladder?.show?.[rung.id] || {};
  const trackName = (id) => ladder.tracks.find((t) => t.id === id).name;
  return {
    prev, above, r, gap, isTarget, checks, trackName,
    here: st.current.some((x) => x.id === rung.id),
    top: Math.max(...ladder.rungs.map((x) => x.n)),
    gapLeft: gap.filter((x) => !done(idx, progress, x.c.id)).length,
    open: (id) => go({ view: 'ladder', rung: id }),
    back: () => go({ view: 'ladder', rung: null, at: rung.id }),
    tick: (item, on) => update((d) => {
      d.ladder ||= { target: null, show: {} };
      const k = textKey(item);
      const cur = { ...(d.ladder.show[rung.id] || {}) };
      if (on) cur[k] = true; else delete cur[k];
      if (Object.keys(cur).length) d.ladder.show[rung.id] = cur; else delete d.ladder.show[rung.id];
    }),
    setTarget: () => update((d) => { d.ladder ||= { target: null, show: {} }; d.ladder.target = isTarget ? null : rung.id; }, { toast: isTarget ? 'Target cleared.' : `Target set: ${rung.title}.` }),
    mode: progress.prefs.rungView === 'list' ? 'list' : 'map',
    setMode: (m) => update((d) => { d.prefs.rungView = m; }),
  };
}

function ShowList({ rung, x }) {
  return (
    <ul className={l.showList}>
      {rung.show.map((s) => (
        <li key={s}><Checkbox checked={Boolean(x.checks[textKey(s)])} onChange={(on) => x.tick(s, on)}>{s}</Checkbox></li>
      ))}
    </ul>
  );
}

function Pager({ x }) {
  return (
    <nav className={l.pager} aria-label="Neighbouring rungs">
      {x.prev ? <button type="button" className={l.pageBtn} onClick={() => x.open(x.prev.id)}><span>↑ Rung below</span>{x.prev.title}</button> : <span />}
      <div className={l.pagerUp}>
        {x.above.map((a) => <button key={a.id} type="button" className={`${l.pageBtn} ${l.pageUp}`} onClick={() => x.open(a.id)}><span>Rung above{x.above.length > 1 ? `, ${x.trackName(a.track).toLowerCase()}` : ''} ↓</span>{a.title}</button>)}
      </div>
    </nav>
  );
}

function RungPage({ ctx, rung, states, currentPhase, selected }) {
  const x = useRung(ctx, rung);
  return x.mode === 'map'
    ? <RungMapPage key={rung.id} ctx={ctx} rung={rung} x={x} states={states} currentPhase={currentPhase} selected={selected} />
    : <RungListPage ctx={ctx} rung={rung} x={x} />;
}

const viewOptions = [{ value: 'map', label: 'Map' }, { value: 'list', label: 'List' }];

// Map view: the rung's own map in the full-screen frame, with the rung and its checklist in a side panel that hides.
function RungMapPage({ ctx, rung, x, states, currentPhase, selected }) {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const [dockSlot, setDockSlot] = useState(null); // the side panel's footer, where the zoom bar can dock
  // Opens on what is new at this rung (new competencies, or ones asked at a higher level than the rung below);
  // everything it asks is one switch away. The first rung has nothing below it, so it shows everything.
  const [scope, setScope] = useState('new');
  const all = x.r.reqs;
  const list = scope === 'new' && x.prev ? x.gap : all;
  // Keyed on the ids themselves, so the map redraws (and re-centres) only when the set of competencies changes.
  const idsKey = list.map((q) => q.c.id).join(',');
  const ids = useMemo(() => (idsKey ? idsKey.split(',') : []), [idsKey]);
  const before = useMemo(() => new Map(x.prev ? rungRequirements(ctx.idx.competencies, x.prev).map((q) => [q.c.id, q.level]) : []), [ctx.idx, x.prev]);
  const need = useMemo(() => Object.fromEntries(all.map((q) => [q.c.id, { level: q.level, from: before.get(q.c.id) || 0 }])), [all, before]);
  const trackLabel = x.trackName(rung.track);
  const end = useMemo(() => ({ badge: `Rung ${rung.n} · ${trackLabel}`, title: rung.title, text: `To move up: ${rung.gate}` }), [rung, trackLabel]);
  return (
    <div className={cs.workspace}>
      <aside className={`${cs.sidebar} ${collapsed ? cs.sidebarCollapsed : ''}`} aria-label="Rung and view">
        <button type="button" className={cs.collapse} onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? 'Show the rung panel' : 'Hide the rung panel'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          <span className={cs.collapseLabel}>{collapsed ? rung.title : 'Hide'}</span>
        </button>
        {!collapsed && (
          <div className={cs.sideScroll}>
            <div className={l.sideRung}>
              <button type="button" className={v.backLink} onClick={x.back}>← Career ladder</button>
              <p className={v.crumb}>Rung {rung.n} of {x.top} · {x.trackName(rung.track)}</p>
              <h1 className={l.sideTitle}>{rung.title}</h1>
              <p className={l.sideTags}>
                {rung.outlook && <span className={l.outlookTag}>{rung.outlook.tag}</span>}
                {x.here && <span className={l.hereTag}>You are here</span>}
                {x.isTarget && <span className={l.targetTag}>Your target</span>}
              </p>
              <p className={cs.statsSub}>Learn {x.r.met} of {x.r.reqs.length} demonstrated · Show {x.r.shown} of {rung.show.length} ticked · about {x.r.hours} h in all</p>
              <button type="button" className={x.isTarget ? v.btnSecondary : v.btnPrimary} onClick={x.setTarget}>{x.isTarget ? 'Clear my target' : 'Set as my target'}</button>
            </div>
            <Segmented label="View" value="map" onChange={x.setMode} options={viewOptions} />
            {x.prev && <Segmented label="Competencies" value={scope} onChange={setScope} options={[{ value: 'new', label: `New here (${x.gap.length})` }, { value: 'all', label: `Everything (${all.length})` }]} />}
            <p className={cs.sideNote}>Each card shows the level this rung needs. Blue means new at this rung or higher than on the rung below{x.prev ? ` (${x.prev.title})` : ''}.</p>
            <div className={l.sideBlock}>
              <h2 className={l.sideH}>Show at work <span className={v.count}>{x.r.shown}/{rung.show.length}</span></h2>
              <ShowList rung={rung} x={x} />
            </div>
            <dl className={l.sideFacts}>
              <div><dt>Experience</dt><dd>{rung.yoe}</dd></div>
              <div><dt>Owns</dt><dd>{rung.owns}</dd></div>
              <div><dt>To move up</dt><dd>{rung.gate}</dd></div>
            </dl>
            <p className={cs.sideNote}>The List view lists every competency. <button type="button" className={v.linkBtn} onClick={x.back}>About this rung</button> has its titles, level codes and what the World Economic Forum says about its skills.</p>
            <Pager x={x} />
          </div>
        )}
        <div ref={setDockSlot} className={cs.dockSlot} />
      </aside>
      <RungMap dockSlot={dockSlot} ctx={ctx} ids={ids} onShowAll={() => setScope('all')} need={need} end={end} states={states} currentPhase={currentPhase} selected={selected} />
    </div>
  );
}

// List view: what the rung asks you to learn, as lists (its explanation is in the ladder's panel).
function RungListPage({ ctx, rung, x }) {
  const headRef = useRef(null);
  // A new rung is a new page: start at the top, with focus on its title.
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); headRef.current?.focus({ preventScroll: true }); }, [rung.id]);
  const { prev, r, gap, gapLeft } = x;

  return (
    <div className={v.page}>
      <div className={l.listTop}>
        <button type="button" className={v.backLink} onClick={x.back}>← Career ladder</button>
        <Segmented label="View" value="list" onChange={x.setMode} options={viewOptions} />
      </div>

      <section className={`${l.detail} ${l.rungPage} ${l[`t_${rung.track}`]}`} aria-labelledby="rung-title">
        <div className={l.detailHead}>
          <p className={v.crumb}>Rung {rung.n} of {x.top} · {x.trackName(rung.track)}{x.here && <span className={`${l.hereTag} ${l.crumbTag}`}>You are here</span>}{x.isTarget && <span className={`${l.targetTag} ${l.crumbTag}`}>Your target</span>}</p>
          <h1 id="rung-title" ref={headRef} tabIndex={-1} className={l.detailTitle}>{rung.title}: what to learn</h1>
          <p className={v.headMeta}>Learn {r.met} of {r.reqs.length} demonstrated · about {r.hours} h in all. <button type="button" className={v.linkBtn} onClick={x.back}>About this rung</button></p>
        </div>

        <section className={l.half} aria-labelledby="h-gap">
          <h2 id="h-gap" className={v.h2}>{prev ? `New since ${prev.title}` : 'What to learn'} <span className={v.count}>{gap.length - gapLeft}/{gap.length}</span></h2>
          <p className={v.muted}>{prev ? 'Competencies this rung adds, or asks at a higher level than the rung below.' : 'Everything this rung asks of the roadmap.'}</p>
          {gap.length ? <ReqList ctx={ctx} list={gap} showFrom /> : <p className={v.muted}>Nothing new to learn: this rung is decided by what you show.</p>}
        </section>

        {prev && (
          <details className={l.more}>
            <summary>Everything this rung asks of the roadmap ({r.reqs.length} competencies)</summary>
            <ReqList ctx={ctx} list={r.reqs} />
          </details>
        )}
      </section>

      <Pager x={x} />
    </div>
  );
}
