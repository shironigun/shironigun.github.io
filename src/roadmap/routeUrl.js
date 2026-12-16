// Writes a /roadmap location to the address bar. Its own module so the history rule can be tested without the app.
// The current address is compared hash included: the method page's #phase-N would otherwise never match and every
// write of the same address would add a history entry.
export function writeUrl({ view, open, rung, at, anchor }, push, w = window) {
  const q = new URLSearchParams();
  if (view !== 'today') q.set('view', view);
  if (view === 'ladder' && rung) q.set('rung', rung);
  else if (view === 'ladder' && at) q.set('at', at);
  if (open) q.set(open.kind, open.id);
  const url = `/roadmap${q.toString() ? `?${q}` : ''}${view === 'method' && anchor ? `#${anchor}` : ''}`;
  if (url === w.location.pathname + w.location.search + w.location.hash) return;
  w.history[push ? 'pushState' : 'replaceState']({}, '', url);
}
