import { useEffect, useState } from 'react';
// Text measurement for the canvas layout: nodes are sized to their real rendered text,
// so nothing spills out of a chip or gets cut off. Uses the page's own fonts through a
// canvas context; outside a browser (tests, build checks) it falls back to an estimate.

const BODY = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const DISPLAY = "'Schibsted Grotesk', Inter, system-ui, sans-serif";
let ctx = null;
const cache = new Map();

function context() {
  if (ctx || typeof document === 'undefined') return ctx;
  try { ctx = document.createElement('canvas').getContext('2d'); } catch { ctx = null; }
  return ctx;
}

// Width in px of `text` at `size` px and `weight`, with optional letter spacing (em) and upper case.
export function textWidth(text, size, weight = 500, { spacing = 0, upper = false, display = false } = {}) {
  const str = upper ? String(text).toUpperCase() : String(text);
  const key = `${display ? 1 : 0}|${weight}|${size}|${spacing}|${str}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const c = context();
  let w;
  if (c) {
    c.font = `${weight} ${size}px ${display ? DISPLAY : BODY}`;
    w = c.measureText(str).width;
  } else {
    w = str.length * size * (weight >= 600 ? 0.6 : 0.56);
  }
  w += str.length * spacing * size;
  w = Math.ceil(w);
  cache.set(key, w);
  return w;
}

// Clear the cache once web fonts have loaded, so later layouts use their real metrics.
export function resetMeasure() { cache.clear(); }

export const TYPE_TAG = { skill: 'Skill', tool: 'Tool', framework: 'Framework', standard: 'Standard', law: 'Law', practice: 'Practice' };

// The small uppercase type badge: text + 12px padding.
export const tagWidth = (type) => (TYPE_TAG[type] ? textWidth(TYPE_TAG[type], 10.5, 700, { spacing: 0.04, upper: true }) + 12 : 0);

// Lines a string wraps to in `width` px (greedy, by words).
export function lineCount(text, width, size, weight) {
  const words = String(text).split(/\s+/);
  let lines = 1;
  let line = 0;
  const space = textWidth(' ', size, weight);
  for (const w of words) {
    const ww = textWidth(w, size, weight);
    if (line && line + space + ww > width) { lines += 1; line = ww; } else line += (line ? space : 0) + ww;
  }
  return lines;
}

// Re-run layouts once the page's web fonts have loaded: returns a counter to use as a memo dependency.
export function useFontsReady() {
  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => { if (live) { resetMeasure(); setV((x) => x + 1); } });
    return () => { live = false; };
  }, []);
  return v;
}
