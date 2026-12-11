// CH-V4 (Plan A, Task 11): after `vite build`, no REF-MARKER-<id> may appear anywhere in dist/ except in the lazy
// reference chunks. Every challenge reference file carries a marker; the reference is meant to load only through
// src/roadmap/ChallengeReference.jsx, as its own chunk, so a marker in the main bundle, a shared chunk, a page or a
// source map means reference content leaked into code the app loads up front.
// This guards against accidental exposure through the app. It is not access control: the reference files are public in
// the site's source.
//
// Run: node scripts/check-reference-chunks.mjs [dist-directory]   (default: dist)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARKER = /REF-MARKER-[A-Za-z0-9_-]+/g;
// A lazy reference chunk: Vite names the chunk after the reference file (ch1.reference-<hash>.js).
export const LAZY_REFERENCE_CHUNK = /(^|\/)[a-z0-9][a-z0-9-]*\.reference[.-][^/]*\.js$/i;
const TEXT = /\.(js|mjs|cjs|css|html|json|map|txt|xml|svg|webmanifest)$/i;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

// Returns { files, leaks: [{ file, markers }] } for a dist directory. Throws when the directory does not exist.
export function scanDist(dist) {
  if (!fs.existsSync(dist)) throw new Error(`${dist} does not exist: run the build first`);
  const leaks = [];
  let files = 0;
  for (const file of walk(dist)) {
    if (!TEXT.test(file)) continue;
    files += 1;
    const rel = path.relative(dist, file).replaceAll('\\', '/');
    if (LAZY_REFERENCE_CHUNK.test(rel)) continue;
    const markers = [...new Set(fs.readFileSync(file, 'utf8').match(MARKER) || [])];
    if (markers.length) leaks.push({ file: rel, markers });
  }
  return { files, leaks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = path.resolve(process.argv[2] || 'dist');
  const { files, leaks } = scanDist(dist);
  if (leaks.length) {
    for (const l of leaks) console.error(`✗ ${l.file} holds ${l.markers.join(', ')}: reference content is outside its lazy chunk`);
    console.error('Reference files may be loaded only through src/roadmap/ChallengeReference.jsx (import.meta.glob, eager: false).');
    process.exit(1);
  }
  console.log(`✓ reference chunks: no reference marker outside a lazy reference chunk (${files} files scanned)`);
}
