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

// Approved exceptions, each with its reason. Keyed "competency:gateway". A string allows the whole gateway for that competency. An object
// { tools, reason } is narrow: only a match whose text is one of `tools` is allowed, any other match of the gateway still fails, the topic
// check still runs, and the entry fails the build as stale when the competency no longer mentions one of its tools.
export const ALLOWED = {
  'GV-10:embeddings and vector search': "Only the level-2 part of the exercise extends the rules to the P2 assistant's vector index. RAG stays recommended so the Associate PM rung, which asks GV-10 at level 1, stays valid (decision of 10 Dec 2026).",
  'AI-31:MCP': 'Connecting an MCP server is a coding-agent setting, labelled "usage only"; the protocol is taught in AI-26 (re-audit of 11 Dec 2026).',
  'EV-13:observability and tracing': { tools: ['Langfuse'], reason: 'Langfuse is one example of a hosted evaluation platform in the build-versus-buy note; Promptfoo is the primary harness and the exercise runs without Langfuse (decision-register.md, r2 ruling, 15 Dec 2026, decided by the external reviewer under the owner\'s delegation).' },
  'AI-24:MCP': 'Names MCP as one source of tools under tool use; AI-26, in the same phase, builds on AI-24 and teaches the protocol (re-audit of 11 Dec 2026).',
};

// A project may not require, recommend or demonstrate a competency from a later phase (Batch 2 moved P4 to phase 5 with EV-13 for this reason).
export function projectPhaseErrors(projects, node) {
  const arr = (x) => (Array.isArray(x) ? x : []); const errors = [];
  for (const p of projects) for (const [field, verb] of [['prereqs', 'requires'], ['recommended', 'recommends'], ['competencies', 'claims to demonstrate']]) for (const id of arr(p[field])) if ((node(id)?.phase ?? 0) > p.phase) errors.push(`${p.id}: ${verb} ${id}, which comes later`);
  return errors;
}

const flat = (tree) => (tree || []).flatMap((n) => [n.t, ...flat(n.kids)]);

export function sequenceErrors(competencies, allowed = ALLOWED) {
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
      const allow = allowed[`${c.id}:${g.name}`]; const narrow = allow && typeof allow === 'object';
      if (g.teachers.includes(c.id) || (allow && !narrow)) continue;
      const strict = chain(c.id, ['prereqs']);
      const soft = chain(c.id, ['prereqs', 'recommended']);
      const has = (set) => g.teachers.some((t) => set.has(t));
      const hits = [...needs.matchAll(new RegExp(g.use.source, g.use.flags.replace('g', '') + 'g'))].map((m) => m[0]);
      const rest = narrow ? hits.filter((h) => !allow.tools.some((x) => x.toLowerCase() === h.toLowerCase())) : hits;
      if (narrow && rest.length === hits.length) errors.push(`${c.id}: the allowance for ${g.name} (${allow.tools.join(', ')}) is stale: the competency no longer mentions it`);
      const hit = rest.length ? [rest[0]] : null;
      if (hit && !has(strict)) errors.push(`${c.id} uses ${g.name} ("${hit[0]}") but no teacher (${g.teachers.join(' or ')}) is in its prerequisite chain`);
      else if (g.topics !== false) {
        const t = !hit && topics.match(g.use);
        if (t && !has(soft)) errors.push(`${c.id} has a topic on ${g.name} ("${t[0]}") but no teacher (${g.teachers.join(' or ')}) is in its prerequisite or recommended chain`);
      }
    }
  }
  return errors;
}
