import { useEffect, useMemo, useRef, useState } from 'react';
import { stateOf } from './logic';
import { pillarName } from './ui';
import { Glyph } from './canvas/nodes';
import v from './Views.module.css';

// Command-palette search (/ or Ctrl+K): competencies, their topics, projects and resources.
export default function SearchPalette({ ctx, onClose, onPick }) {
  const { idx, progress } = ctx;
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const returnTo = useRef(document.activeElement);

  useEffect(() => {
    input.current?.focus();
    return () => returnTo.current?.focus?.();
  }, []);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (text) => words.every((w) => text.toLowerCase().includes(w));
    if (!words.length) {
      return progress.focus.map((id) => ({ kind: 'c', id, group: 'Your focus', title: idx.byId.get(id).title, sub: `${id} · ${pillarName(idx, idx.byId.get(id).pillar)}` }));
    }
    const out = [];
    for (const c of idx.competencies) {
      if (hit(`${c.id} ${c.title} ${c.group}`)) out.push({ kind: 'c', id: c.id, group: 'Competencies', title: c.title, sub: `${c.id} · ${pillarName(idx, c.pillar)} · Phase ${c.phase}` });
    }
    for (const t of idx.topicById.values()) {
      if (hit(t.t)) out.push({ kind: 't', id: t.id, group: 'Topics, skills and tools', title: t.t, sub: `${t.type === 'concept' ? 'Topic' : t.type[0].toUpperCase() + t.type.slice(1)} in ${idx.byId.get(t.comp).title}` });
    }
    for (const p of idx.projects) if (hit(`${p.id} ${p.name} ${p.summary}`)) out.push({ kind: 'p', id: p.id, group: 'Projects', title: p.name, sub: `Project ${p.id.slice(1)} · Phase ${p.phase}` });
    for (const r of idx.resources) if (hit(`${r.title} ${r.provider}`)) out.push({ kind: 'r', id: r.id, group: 'Resources', title: r.title, sub: `${r.provider} · ${r.cost === 'free' ? 'Free' : r.cost === 'pro' ? 'DeepLearning.AI Pro' : 'Paid'}` });
    const order = ['Competencies', 'Topics, skills and tools', 'Projects', 'Resources'];
    return out.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)).slice(0, 60);
  }, [q, idx, progress.focus]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    document.getElementById(`sr-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); onPick(results[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    else if (e.key === 'Tab') e.preventDefault();
  };

  let lastGroup = null;
  return (
    <div className={v.paletteWrap}>
      <div className={v.scrim} onClick={onClose} aria-hidden="true" />
      <div className={v.palette} role="dialog" aria-modal="true" aria-label="Search the roadmap">
        <div className={v.paletteInput}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
            aria-autocomplete="list"
            placeholder="Search competencies, topics, projects and resources"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
          />
          <kbd className={v.kbd}>Esc</kbd>
        </div>
        <ul id="search-results" className={v.paletteList} role="listbox" aria-label="Results">
          {results.length === 0 && <li className={v.paletteEmpty} role="presentation">{q ? 'Nothing matches. Try a shorter word.' : 'Type to search. Your focus appears here.'}</li>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return [
              head && <li key={`h-${head}`} className={v.paletteGroup} role="presentation">{head}</li>,
              <li key={`${r.kind}-${r.id}-${i}`} id={`sr-${i}`} role="option" aria-selected={i === active} className={`${v.paletteItem} ${i === active ? v.paletteActive : ''}`}
                onPointerEnter={() => setActive(i)} onClick={() => onPick(r)}>
                {r.kind === 'c' ? <Glyph state={stateOf(idx, progress, r.id)} /> : <span className={v.paletteKind} aria-hidden="true">{r.kind === 'p' ? '◆' : '↗'}</span>}
                <span className={v.paletteText}><span>{r.title}</span><span className={v.muted}>{r.sub}</span></span>
              </li>,
            ];
          })}
        </ul>
        <p className={v.paletteFoot}><kbd className={v.kbd}>↑</kbd><kbd className={v.kbd}>↓</kbd> to move · <kbd className={v.kbd}>Enter</kbd> to open · competencies fly to their place on the map</p>
      </div>
    </div>
  );
}
