import { useMemo } from 'react';
import { matches, stateOf } from './logic';

// Each competency's state and whether it passes the current filters.
export function useMapData(idx, progress, f) {
  const states = useMemo(() => Object.fromEntries(idx.competencies.map((c) => [c.id, stateOf(idx, progress, c.id)])), [idx, progress]);
  const visible = useMemo(() => {
    const out = new Set();
    for (const c of idx.competencies) {
      if (!matches(idx, c, f.q)) continue;
      if (f.pillars.length && !f.pillars.includes(c.pillar)) continue;
      if (f.priority && c.priority !== f.priority) continue;
      if (f.target && c.target !== Number(f.target)) continue;
      if (f.state && states[c.id] !== f.state) continue;
      if (f.phase && c.phase !== Number(f.phase)) continue;
      out.add(c.id);
    }
    return out;
  }, [idx, f, states]);
  return { states, visible };
}
