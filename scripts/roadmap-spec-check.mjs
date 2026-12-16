// Verbose report on the roadmap build spec against the data (read-only). `--write` regenerates the three files that
// are derived from the spec text: prerequisites.json, evidence.json and scripts/fixtures/spec-target-partition.json.
// The baseline (scripts/fixtures/spec-baseline.json) is written by hand: it records what is known about each discrepancy.
import fs from 'node:fs';
import { mergeLadder } from '../src/roadmap/ladder.js';
import { FILES, partition, resourceSets, unitsOf } from '../src/roadmap/model.js';
import { readSpec, deriveAll, discrepancies, retiredTarget, readPre } from './lib/spec-parse.mjs';
import { TARGET, ACK, targetPartition } from './roadmap-model-check.mjs';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const raw = read(FILES.cur);
const cur = mergeLadder(raw, read('src/content/roadmap/ladder.json'), read('src/content/roadmap/overrides.json'), read('src/content/roadmap/practice.json')).curriculum;
const spec = readSpec(process.cwd()); const d = deriveAll(spec, cur, raw, readPre(process.cwd()));
if (d.problems.length) { console.error(d.problems.join('\n')); process.exit(1); }

// One item per line keeps the diffs of a regenerated file readable.
const json = (o) => `{\n${Object.entries(o).map(([k, v]) => ` ${JSON.stringify(k)}: ${Array.isArray(v) ? `[\n${v.map((x) => `  ${JSON.stringify(x)}`).join(',\n')}\n ]` : JSON.stringify(v)}`).join(',\n')}\n}\n`;
if (process.argv.includes('--write')) {
  const t = targetPartition(spec, cur).partition;
  fs.writeFileSync(FILES.prereq, json(d.prerequisites));
  fs.writeFileSync(FILES.evidence, json(d.evidence));
  fs.writeFileSync(ACK, `{\n "version": 1,\n "note": "Downgrades with no benefit line, acknowledged on 15 Dec 2026 (decision-register.md ruling b): a reason to downgrade is not a benefit from doing it first, so none is invented. An entry goes stale, and fails the build, when its record gains a benefit line or its reason changes.",\n "entries": [\n${d.prerequisites.records.filter((r) => r.population === 'spec' && r.benefitStatus === 'unresolved').map((r) => `  ${JSON.stringify({ id: r.id, downgradeReason: r.downgradeReason })}`).join(',\n')}\n ]\n}\n`);
  fs.writeFileSync(TARGET, json({ version: 1, source: 'recomputed by scripts/roadmap-model-check.mjs from the spec files and the data; review any change', counts: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.length])), ...t }));
  console.log('wrote prerequisites.json, evidence.json, acknowledged-benefits.json and spec-target-partition.json');
}

const now = partition(cur.resources.map((r) => r.id), resourceSets(unitsOf(cur)));
const tgt = targetPartition(spec, cur).partition;
const n = (p) => Object.entries(p).map(([k, v]) => `${k} ${v.length}`).join(', ');
console.log(`spec files: ${spec.prereq.length} prerequisite lines, ${spec.placements.length} placement lines (${spec.removed.length} REMOVED lines, ${spec.globalRemovals.length} global removals), ${spec.newDefs.length} NEW resources, ${spec.verdictLines.length} verdict lines holding ${spec.verdicts.length} ids`);
console.log(`Batch 1 current partition (${cur.resources.length} catalogue ids): ${n(now)}`);
console.log(`spec target partition (${Object.values(tgt).flat().length} ids): ${n(tgt)}; retired by verdict ${retiredTarget(spec).size - spec.globalRemovals.length} + global removals ${spec.globalRemovals.length}`);
console.log('known discrepancies:'); for (const x of discrepancies(spec, cur, d.facts)) console.log(`  ${x.id} [${x.source}] ${x.countingMethod}: ${x.subject}`);
console.log('seeded decisions (check each against its sourceRef):'); for (const x of d.evidence.decisions) console.log(`  ${x.id} ${x.basis} ${x.status} ${x.subject}: ${x.decision.slice(0, 90)} <- ${x.sourceRef}`);
