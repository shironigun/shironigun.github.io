// Gist sync: the rule that decides whether to save, load or ask. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncDecision } from '../src/roadmap/sync.js';

const A = '2026-12-12T10:00:00.000Z';
const B = '2026-12-12T11:00:00.000Z';
const C = '2026-12-12T12:00:00.000Z';

test('S1 nothing on GitHub yet: save this browser', () => {
  assert.equal(syncDecision({ local: A, remote: undefined, synced: null }), 'push');
  assert.equal(syncDecision({ local: null, remote: undefined, synced: null }), 'push');
});

test('S2 already in step: do nothing', () => {
  assert.equal(syncDecision({ local: A, remote: A, synced: A }), 'none');
  assert.equal(syncDecision({ local: A, remote: A, synced: null }), 'none', 'same copy on first connect');
});

test('S3 only one side changed since the last sync', () => {
  assert.equal(syncDecision({ local: B, remote: A, synced: A }), 'push', 'changed here: save it');
  assert.equal(syncDecision({ local: A, remote: B, synced: A }), 'pull', 'changed on another device: load it');
});

test('S4 both changed: ask, never overwrite silently', () => {
  assert.equal(syncDecision({ local: B, remote: C, synced: A }), 'conflict');
});

test('S5 first connect on a device', () => {
  assert.equal(syncDecision({ local: null, remote: B, synced: null }), 'pull', 'an empty browser takes the gist');
  assert.equal(syncDecision({ local: A, remote: B, synced: null }), 'conflict', 'a browser with its own progress is asked');
});

test('S6 progress cleared after syncing is saved, not undone by the old copy', () => {
  assert.equal(syncDecision({ local: null, remote: A, synced: A }), 'push');
});
