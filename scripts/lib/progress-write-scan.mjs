// The PATH-1 scanner (Plan A, Task 5). It reads source text and reports every place that could write, replace or publish
// the learner's saved progress, so a new path cannot appear without a registry entry (scripts/progress-write-registry.json)
// and a rule row in the plan. Used by scripts/roadmap-path-guard.test.mjs.
import fs from 'node:fs';
import path from 'node:path';

// Comments are removed (line numbers kept). `//` counts as a comment only when it does not follow `:` or a quote, so URLs
// stay; `/*` only at the start of a line or after whitespace or `{`, so globs such as '**/*.js' stay.
export function stripComments(text) {
  const noBlock = text.replace(/(^|[\s{(])\/\*[\s\S]*?\*\//g, (m, pre) => pre + m.slice(pre.length).replace(/[^\n]/g, ' '));
  return noBlock.split('\n').map((line) => line.replace(/(^|[^:'"`\w/])\/\/.*$/, '$1')).join('\n');
}

const PATTERNS = [
  // Direct storage writes (any use of a storage object other than reading with getItem, and not `typeof localStorage`).
  { mechanism: 'storage', re: /(?<!typeof\s)\b(localStorage|sessionStorage)\b(?!\s*\.\s*getItem\b)/g },
  { mechanism: 'idb-cache', re: /\b(indexedDB\s*\.\s*(open|deleteDatabase)|caches\s*\.\s*(open|delete|match|keys))\b/g },
  { mechanism: 'idb-mutation', re: /\b\w*(?:[Ss]tore|[Cc]ache|IDB\w*)\w*\s*\.\s*(put|add|delete|clear|addAll)\s*\(|objectStore\s*\([^)]*\)\s*\.\s*(put|add|delete|clear)\s*\(/g },
  { mechanism: 'progress-key', re: /['"`]roadmap-progress['"`]/g },
  { mechanism: 'state-call', re: /\b(applyBackup|replaceFromSync|resetProgress|undo|mergeRemoteChallenges|retrySave)\s*\(/g },
  { mechanism: 'sync-write', re: /\bwriteGist\s*\(|api\.github\.com\/gists|\bgh\(\s*[`'"]\/gists/g },
];
const STATE_ASSIGN = /(^|[^.\w$])state\s*=(?!=)/g; // store.js only
const STORE_EXPORT_WORDS = /restore|import|replace|reset|apply/i;

// Every regex metacharacter, backslash included, so the text matches only itself.
export const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The literal a key expression stands for: a string literal, or an identifier declared as `const NAME = '...'` in the file.
export function resolveKey(expr, text) {
  const e = expr.trim();
  const lit = e.match(/^(['"`])((?:(?!\1).)*)\1$/);
  if (lit) return lit[2];
  if (/^[A-Za-z_$][\w$]*$/.test(e)) {
    const d = text.match(new RegExp(`\\bconst\\s+${escapeRegExp(e)}\\s*=\\s*(['"\`])((?:(?!\\1).)*)\\1`));
    if (d) return d[2];
  }
  return null; // computed or unknown: cannot be checked, so it is not allowed
}

// All hits in one file: { file, line, mechanism, text }.
export function scanFile(file, source) {
  const text = stripComments(source);
  const lines = text.split('\n');
  const hits = [];
  const add = (i, mechanism, extra = {}) => hits.push({ file, line: i + 1, mechanism, text: lines[i].trim(), ...extra });
  lines.forEach((ln, i) => {
    for (const { mechanism, re } of PATTERNS) {
      re.lastIndex = 0;
      if (re.test(ln)) add(i, mechanism);
    }
    if (file === 'src/roadmap/store.js') { STATE_ASSIGN.lastIndex = 0; if (STATE_ASSIGN.test(ln)) add(i, 'state-assign'); }
  });
  if (file === 'src/roadmap/store.js') {
    const names = new Set();
    for (const m of text.matchAll(/\bexport\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
    for (const m of text.matchAll(/\bexport\s*\{([^}]*)\}/g)) for (const n of m[1].split(',')) { const nm = n.trim().split(/\s+as\s+/).pop(); if (nm) names.add(nm); }
    for (const n of names) if (STORE_EXPORT_WORDS.test(n)) hits.push({ file, line: lines.findIndex((l) => l.includes(n)) + 1, mechanism: 'store-export', text: n });
  }
  return { hits, text };
}

// Judge one storage hit in a file that has a narrow exemption.
function exemptStorage(hit, text, exemption) {
  if (!exemption) return false;
  // Every use of a storage object on this line must be an allowed operation on the allowed key.
  const calls = [...hit.text.matchAll(/\b(?:local|session)Storage\s*\.\s*(\w+)\s*\(\s*([^,)]*)/g)];
  const bare = hit.text.match(/\b(localStorage|sessionStorage)\b/g) || [];
  if (!calls.length || calls.length !== bare.length) return false; // a storage object used some other way
  return calls.every(([, op, arg]) => {
    if (!exemption.operations.includes(op)) return false;
    const key = resolveKey(arg, text);
    return key !== null && key === exemption.key && key !== 'roadmap-progress';
  });
}

// Check a set of files against the registry. files: [{ file, source }] with forward-slash paths.
// Returns the list of problems (empty when everything found is registered and nothing registered has gone stale).
export function checkFiles(files, registry) {
  const problems = [];
  const used = registry.entries.map(() => 0);
  for (const { file, source } of files) {
    const { hits, text } = scanFile(file, source);
    const exemption = registry.exemptions.find((e) => e.file === file);
    for (const hit of hits) {
      if (hit.mechanism === 'storage' && exemptStorage(hit, text, exemption)) continue;
      const i = registry.entries.findIndex((e) => e.file === file && e.mechanism === hit.mechanism && hit.text.includes(e.context));
      if (i < 0) { problems.push(`${file}:${hit.line} ${hit.mechanism} is not registered: ${hit.text}`); continue; }
      used[i] += 1;
    }
  }
  registry.entries.forEach((e, i) => {
    const want = e.count ?? 1;
    if (files.some((f) => f.file === e.file) && used[i] !== want) problems.push(`registry entry ${e.file} ${e.mechanism} "${e.context}" (${e.path}) matches ${used[i]} places, expected ${want}`);
  });
  return problems;
}

// The files the guard reads: everything under src/ (code only), and tooling under scripts/ except tests and fixtures.
export function collectFiles(root) {
  const out = [];
  const walk = (dir, keep) => {
    for (const d of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${d.name}`;
      if (d.isDirectory()) { if (d.name !== 'fixtures' && d.name !== 'node_modules') walk(rel, keep); } else if (keep(d.name)) out.push({ file: rel, source: fs.readFileSync(path.join(root, rel), 'utf8') });
    }
  };
  walk('src', (n) => /\.(jsx?|mjs|tsx?)$/.test(n));
  // qa-roadmap-gates.browser.js is pasted into a browser console by hand (Batch 8b): it saves, seeds and restores the learner's keys on purpose,
  // and is never bundled or loaded by the app, so it is not a write path of the app. Named, not a pattern, so no other script gets this.
  walk('scripts', (n) => /\.(mjs|js)$/.test(n) && !/\.test\.mjs$/.test(n) && n !== 'progress-write-scan.mjs' && n !== 'qa-roadmap-gates.browser.js');
  return out;
}
