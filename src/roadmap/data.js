import generated from '../content/roadmap/curriculum.json';
import ladderFile from '../content/roadmap/ladder.json';
import overrides from '../content/roadmap/overrides.json';
import { mergeLadder } from './ladder';

// curriculum.json is the source of truth, edited in this repo (the private fragments were retired on 10 Dec 2026); ladder.json is edited by hand.
// The ladder's own competencies (leadership above Senior) and resources join the curriculum here,
// overrides.json can still patch the curriculum, but it is folded in and kept empty.
export const { curriculum, ladder } = mergeLadder(generated, ladderFile, overrides);
export const extraDescriptions = { ...ladderFile.descriptions, ...overrides.descriptions };
