import generated from '../content/roadmap/curriculum.json';
import ladderFile from '../content/roadmap/ladder.json';
import overrides from '../content/roadmap/overrides.json';
import { mergeLadder } from './ladder';

// curriculum.json is generated from private working files; ladder.json is edited by hand.
// The ladder's own competencies (leadership above Senior) and resources join the curriculum here,
// so a regenerated curriculum never wipes them. overrides.json patches generated competencies the same way.
export const { curriculum, ladder } = mergeLadder(generated, ladderFile, overrides);
export const extraDescriptions = { ...ladderFile.descriptions, ...overrides.descriptions };
