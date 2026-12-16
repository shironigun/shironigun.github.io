// Batch 7b: how a long panel text is shown short without changing it. Pure and deterministic: the excerpt is always a prefix
// of the original (so nothing is rewritten or paraphrased), it ends at a sentence or a word, and the caller shows an
// expander to the complete text whenever `cut` is true.
export const EXCERPT_WORDS = 60;

export function excerptOf(text, maxWords = EXCERPT_WORDS) {
  const s = String(text ?? '');
  const count = (t) => t.split(/\s+/).filter(Boolean).length;
  if (count(s) <= maxWords) return { text: s, cut: false };
  // Leading whole sentences: a sentence ends at . ! or ? followed by white space.
  let end = 0;
  for (const m of s.matchAll(/[.!?]+(?=\s)/g)) {
    const to = m.index + m[0].length;
    if (count(s.slice(0, to)) > maxWords) break;
    end = to;
  }
  if (end > 0) return { text: s.slice(0, end), cut: true };
  // A first sentence longer than the limit: the first words, cut at a space, never inside a word.
  let n = 0; let i = 0;
  for (const m of s.matchAll(/\S+/g)) { n += 1; if (n > maxWords) break; i = m.index + m[0].length; }
  return { text: s.slice(0, i), cut: true, ellipsis: true };
}
