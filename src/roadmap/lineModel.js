// Pure helpers for the Projects transit line, kept free of React and CSS so tests can check them: the words each state
// uses, the in-progress bar, the accessible name of an item, the keyboard order and the preview's aria link.
import { challengeStatus } from './logic';

// One label and glyph per computed state, shared by the line, the board and the focus panel.
export const STATE_UI = {
  counts: { label: 'Counts', glyph: 'done' },
  held: { label: "Doesn't count yet", glyph: 'held' },
  locked: { label: 'Locked', glyph: 'locked' },
  active: { label: 'In progress', glyph: 'active' },
  ready: { label: 'Ready to start', glyph: 'available' },
};
export const stateLabel = (v) => (v.state === 'counts' && v.status === 'validated' ? 'Validated' : STATE_UI[v.state].label);
// A challenge's own states (never a lock): the glyph the board draws for each.
export const CHALLENGE_GLYPH = { new: 'available', later: 'available', draft: 'active', submitted: 'done' };

// Short station labels come from the item (practicalItems); the full name is in the preview and the panel.
export const stationNote = (v) => {
  const blockers = v.missing;
  if (v.state === 'held') return `held · needs ${blockers.slice(0, 2).join(', ')}${blockers.length > 2 ? ` +${blockers.length - 2}` : ''}`;
  if (v.state === 'locked') return 'locked';
  if (v.state === 'active') return `in progress · ${v.deliverablesDone}/${v.deliverablesTotal}`;
  if (v.state === 'ready') return 'ready to start';
  return v.status === 'validated' ? 'validated' : 'counts';
};
export const HALT_NOTE = { counts: 'counts', held: 'held', locked: 'locked', active: 'in progress', ready: 'ready' };
export const haltNote = (v) => (v.startable === false ? 'Not ready' : HALT_NOTE[v.state]);

// The in-progress bar (P0-4): only a project that is genuinely in progress has one. Its fill is the real share of
// deliverables ticked, and is never under 10% once at least one is (so a first tick is visible); with none ticked the
// bar shows only its empty track. Ready, locked, held, counted and not-started items have no bar at all.
export const MIN_FILL = 10;
export function progressBar(v) {
  if (!v || v.state !== 'active') return null;
  const { deliverablesDone: done, deliverablesTotal: total } = v;
  const share = total > 0 ? done / total : 0;
  return { done, total, fill: done > 0 ? Math.min(100, Math.max(MIN_FILL, Math.round(share * 100))) : 0 };
}
export const progressWords = (v) => { const b = progressBar(v); return b ? `${b.done} of ${b.total} deliverables complete` : ''; };

// The accessible name of an item's one control (marker and caption together). It carries what the caption shows
// and what the preview adds, so nothing hidden at low zoom is lost.
export const itemLabel = (it) => `${itemLabelBase(it)}${it.group ? ' No order among these.' : ''}`; // tied items mean no order among themselves
function itemLabelBase(it) {
  if (it.kind === 'challenge') {
    return `${it.id} ${it.title}, practice challenge, ${it.type}, ${it.minutes} minutes, phase ${it.phase}. ${challengeStatus(it)}${it.draft && it.submitted > 0 ? ', draft in progress' : ''}. Best after ${it.bestAfter.map((b) => b.id).join(', ')}. Open the challenge.`;
  }
  const v = it.v;
  const pw = progressWords(v);
  const state = `${stateLabel(v)}${pw ? `, ${pw}` : ''}.`;
  if (v.kind === 'mini') return `${v.id} ${v.project.name}, mini-project, phase ${v.phase}. ${v.startable === false ? 'Not ready. ' : ''}${state} Open details.`;
  return `${v.id} ${v.project.name}, phase ${v.phase}. ${state}${v.isNext ? ' You are here.' : ''} Open details.`;
}

// Keyboard: arrows step through the order, Home and End jump to the first and last item. Returns the id to focus, or null.
export function focusTarget(order, id, key) {
  const i = order.indexOf(id);
  if (i < 0 || !order.length) return null;
  if (key === 'Home') return order[0];
  if (key === 'End') return order[order.length - 1];
  if (key === 'ArrowRight') return order[i + 1] ?? null;
  if (key === 'ArrowLeft') return order[i - 1] ?? null;
  return null;
}
export const NAV_KEYS = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];

// The preview is real text with a stable id; an item points at it with aria-describedby only while it is on screen.
export const PREVIEW_ID = 'transit-preview';
export const describedBy = (shownId, id) => (shownId && shownId === id ? PREVIEW_ID : undefined);

// Who owns the preview. Pointer hover and keyboard focus are tracked separately, so one ending never dismisses what the
// other still needs. The most recently started of the two wins; if it ends, the other takes over if it is still active.
// Escape dismisses the preview and keeps it dismissed for that trigger while it stays hovered or focused; it re-arms when
// the pointer comes in afresh, focus comes in afresh, a different item is reached, or the trigger is left entirely.
export const PREVIEW_START = { hover: null, focus: null, last: null, dismissed: null };
export function previewOwner(st) {
  const id = st.last === 'hover' ? (st.hover ?? st.focus) : (st.focus ?? st.hover);
  return id && id !== st.dismissed ? id : null;
}
export function previewReduce(st, ev) {
  let n = { ...st };
  if (ev.type === 'enter') {
    const fresh = st.hover !== ev.id;
    n = { ...st, hover: ev.id, last: 'hover' };
    if (st.dismissed && (st.dismissed !== ev.id || fresh)) n.dismissed = null;
  } else if (ev.type === 'focus') {
    const fresh = st.focus !== ev.id;
    n = { ...st, focus: ev.id, last: 'focus' };
    if (st.dismissed && (st.dismissed !== ev.id || fresh)) n.dismissed = null;
  } else if (ev.type === 'leave') {
    if (st.hover === ev.id) n.hover = null;
  } else if (ev.type === 'blur') {
    if (st.focus === ev.id) n.focus = null;
  } else if (ev.type === 'escape') {
    const o = previewOwner(st);
    if (o) n.dismissed = o;
  }
  if (n.dismissed && n.dismissed !== n.hover && n.dismissed !== n.focus) n.dismissed = null;
  return n;
}
