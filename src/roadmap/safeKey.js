// Keys that must never be used to read or write a property of a plain object built from data we do not control
// (an imported backup, a synced gist): writing them can alter Object.prototype ("prototype pollution").
// One shared check, used by every place that rebuilds or edits a map keyed by data.
export const isSafeKey = (k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';

// Object.entries / Object.keys without the dangerous keys.
export const safeEntries = (o) => Object.entries(o || {}).filter(([k]) => isSafeKey(k));
export const safeKeys = (o) => Object.keys(o || {}).filter(isSafeKey);
