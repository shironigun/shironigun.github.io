// Sequence rules for the /roadmap curriculum, run by roadmap-check before every build.
// Next up offers a competency only once its strict prerequisites are done, so a concept used before the
// competency that teaches it is in the chain lets Next up offer work too early. Each gateway concept below
// names who teaches it and a pattern for real use of it. A competency that uses one must have a teacher:
//   - in its strict prerequisite chain, when the exercise, criteria or outcomes need it;
//   - in its prerequisite or recommended chain, when only a topic mentions it.
// Found by the sequence audits (10 and 11 Dec 2026): see docs/decisions.md.

export const GATEWAYS = [
  { name: 'Python', teachers: ['AI-01'], use: /\bPython\b|\bnotebook\b|\bpandas\b/, topics: false },
  { name: 'SQL and databases', teachers: ['AI-08'], use: /\bSQL\b|relational database|\bdatabase (table|schema|query)/ },
  { name: 'embeddings and vector search', teachers: ['AI-21', 'AI-16'], use: /\bembedding (models?|cosine|similarity|vectors?|space)\b|\bsentence embeddings?\b|\bvector (search|database|store|index)/i },
  { name: 'RAG', teachers: ['AI-22'], use: /\bRAG\b|retrieval-augmented/i },
  { name: 'agents and tool calling', teachers: ['AI-24', 'AI-20'], use: /\btool[- ]call(s|ing)?\b|\bagent loop\b|\bmulti-agent\b/i },
  { name: 'MCP', teachers: ['AI-26'], use: /\bMCP\b|Model Context Protocol/ },
  { name: 'observability and tracing', teachers: ['SF-07'], use: /\bobservability\b|\bOpenTelemetry\b|\bLangfuse\b|\bLLM traces?\b/i },
];

// Approved exceptions, each with its reason. Keyed "competency:gateway".
export const ALLOWED = {
  'GV-10:embeddings and vector search': "Only the level-2 part of the exercise extends the rules to the P2 assistant's vector index. RAG stays recommended so the Associate PM rung, which asks GV-10 at level 1, stays valid (decision of 10 Dec 2026).",
  'AI-31:MCP': 'Connecting an MCP server is a coding-agent setting, labelled "usage only"; the protocol is taught in AI-26 (re-audit of 11 Dec 2026).',
  'AI-24:MCP': 'Names MCP as one source of tools under tool use; AI-26, in the same phase, builds on AI-24 and teaches the protocol (re-audit of 11 Dec 2026).',
};

const flat = (tree) => (tree || []).flatMap((n) => [n.t, ...flat(n.kids)]);

export function sequenceErrors(competencies) {
  const byId = new Map(competencies.map((c) => [c.id, c]));
  const memo = new Map();
  // Transitive chain through the given link fields.
  const chain = (id, fields) => {
    const key = `${id}|${fields}`;
    if (memo.has(key)) return memo.get(key);
    const out = new Set();
    const walk = (x) => {
      for (const f of fields) for (const p of byId.get(x)?.[f] || []) if (!out.has(p)) { out.add(p); walk(p); }
    };
    walk(id);
    memo.set(key, out);
    return out;
  };
  const errors = [];
  for (const c of competencies) {
    const needs = [c.exercise, ...(c.criteria || []), ...(c.outcomes || [])].join('\n');
    const topics = flat(c.tree).join('\n');
    for (const g of GATEWAYS) {
      if (g.teachers.includes(c.id) || ALLOWED[`${c.id}:${g.name}`]) continue;
      const strict = chain(c.id, ['prereqs']);
      const soft = chain(c.id, ['prereqs', 'recommended']);
      const has = (set) => g.teachers.some((t) => set.has(t));
      const hit = needs.match(g.use);
      if (hit && !has(strict)) errors.push(`${c.id} uses ${g.name} ("${hit[0]}") but no teacher (${g.teachers.join(' or ')}) is in its prerequisite chain`);
      else if (g.topics !== false) {
        const t = !hit && topics.match(g.use);
        if (t && !has(soft)) errors.push(`${c.id} has a topic on ${g.name} ("${t[0]}") but no teacher (${g.teachers.join(' or ')}) is in its prerequisite or recommended chain`);
      }
    }
  }
  return errors;
}
