import generated from '../content/roadmap/curriculum.json';
import ladderFile from '../content/roadmap/ladder.json';
import overrides from '../content/roadmap/overrides.json';
import practice from '../content/roadmap/practice.json';
import evidence from '../content/roadmap/evidence.json';
import prerequisites from '../content/roadmap/prerequisites.json';
import { mergeLadder, learnerCurriculum } from './ladder';

// curriculum.json is the source of truth, edited in this repo (the private fragments were retired on 10 Dec 2026); ladder.json is edited by hand.
// The ladder's own competencies (leadership above Senior) and resources join the curriculum here,
// overrides.json can still patch the curriculum, but it is folded in and kept empty.
// practice.json (hand-edited) adds the mini-projects and the practice challenges after the overrides have run.
const full = mergeLadder(generated, ladderFile, overrides, practice);
// Every screen reads this curriculum. While practice.json has "live": false it holds P1-P5 only (see learnerCurriculum).
export const curriculum = learnerCurriculum(full.curriculum, practice);
export const ladder = full.ladder;
// The four layers (names and which run in parallel), for the sequence engine; the rest of evidence.json is Batch 6's.
export const layers = evidence.layers;
// Batch 6a: what the "Why?" panels and the method page read (evidenceModel.js). The decision log (evidence.decisions) is not used.
export const evidenceData = { evidence, records: prerequisites.records };
export const extraDescriptions = { ...ladderFile.descriptions, ...overrides.descriptions };
