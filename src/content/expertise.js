// The four areas of practice, each a page that gathers the evidence for one kind of work.
// They are topics, not titles: his title is AI Product Analyst everywhere (his call, 6 Dec 2026).
//
// Facts only from the project records (projects.js, method.js) and docs/content/about-mahmood.md.
// Product voice: he decides, specifies and reviews; AI agents write the code. No location, no
// product name, no internal detail. Questions are answered in the third person so an answer reads
// correctly when it is quoted on its own.

export const areas = [
  {
    slug: 'ai-product-management',
    name: 'AI product management',
    short: 'AI product',
    colour: 'var(--c-product)',
    art: 'radar',
    title: 'AI product management: Mahmood Ahmad',
    description: 'How Mahmood Ahmad takes AI features from a business problem to a release: discovery on real use, requirements, clickable prototypes and a release gate.',
    lead: 'I take AI features from the business problem to a release the team can trust: checked against real use, specified down to what the AI must never do, prototyped, then gated.',
    intro: [
      'My title is AI Product Analyst. At Perseus Group, part of Constellation Software, I do the team’s business analysis and product work on an enterprise dealership CRM, alongside the Product Owner.',
      'The AI work here is product work: deciding what a feature is for, what it may do on its own, and how we will know it is ready. AI agents write the code for my prototypes and tools; the product decisions are mine.',
    ],
    practices: [
      { title: 'Discovery on real use', body: 'Before a feature is specified, I test the idea against real conversations and real dealers. On Promise Tracker that turned a sentiment score into a list of what the dealership still owes its customers.' },
      { title: 'Requirements that include the AI’s limits', body: 'I specify the requirements, the rules the AI follows and what it must never say, so the behaviour is decided before anyone builds it.' },
      { title: 'Prototypes people can click', body: 'I shape each idea and specify a prototype for Figma Make and Claude Code, so the team decides on something real. Three AI prototypes so far.' },
      { title: 'A release gate for AI', body: 'I set the quality criteria and the release gate every change must pass, because an AI feature can pass a test once and fail it the next time.' },
    ],
    evidence: ['promise-tracker', 'ai-prototyping', 'design-phase', 'product-decisions', 'hackathon-2025', 'feature-guides'],
    questions: [
      { q: 'What is Mahmood Ahmad’s role in AI product work?', a: 'He is an AI Product Analyst on an enterprise dealership CRM at Perseus Group, part of Constellation Software, leading AI feature definition, prototyping and evaluation alongside the QA team. On AI Promise Tracker he led the product definition, from the first question to a feature now in pilot.' },
      { q: 'Is Mahmood Ahmad an AI product manager?', a: 'His title is AI Product Analyst. His work covers the product side of AI features, from discovery and requirements to prototypes and the release gate, done alongside the Product Owner.' },
      { q: 'Which AI features has he worked on?', a: 'He led the product definition of AI Promise Tracker, now in pilot; built AI prototypes with Figma Make and Claude Code; and assisted on an AI campaign-planning feature, building its evaluation.' },
    ],
  },
  {
    slug: 'ai-evaluation',
    name: 'AI evaluation',
    short: 'AI evaluation',
    colour: 'var(--c-ai)',
    art: 'pipeline',
    title: 'AI evaluation and LLM testing: Mahmood Ahmad',
    description: 'How Mahmood Ahmad evaluates AI features and AI-built software: one test per rule, three runs per case, results from real runs, and audits that make red count.',
    lead: 'An AI feature can pass a test once and fail it the next time. So I test every rule the model can get wrong, run each case three times, and count it only when all three pass.',
    intro: [
      'The same standard applies to software that AI agents build for me. An API test suite they wrote under my direction passed with the backend switched off, so I had it audited and set four rules that make every red result count.',
      'My own QA plugin is held to the same bar: nine behavioural evaluations, every result reviewed by a person. And because a method only helps if the team can use it, I wrote a course that teaches it.',
    ],
    practices: [
      { title: 'One test per rule', body: 'Every rule a model can get wrong gets its own test case, so a failure points at the rule that broke.' },
      { title: 'Three runs, all must pass', body: 'Answers change from run to run, so each case runs three times and counts only when all three pass.' },
      { title: 'Results from real runs', body: 'A result counts only when a real run produced it, never because an agent reported success.' },
      { title: 'Teach the method', body: 'I wrote the Skills Evals Lab, a 17-lesson beginner course with six hands-on labs, so the team can evaluate AI skills the same way.' },
    ],
    evidence: ['ai-evaluation', 'promise-tracker', 'ai-test-suite-audit', 'qa-plugin', 'feature-intelligence', 'ai-qa-workbench'],
    questions: [
      { q: 'How does Mahmood Ahmad evaluate AI features?', a: 'With one test for every rule the model can get wrong, each case run three times and counted only when all three runs pass, and a release gate every change must pass before it ships.' },
      { q: 'What is the Skills Evals Lab?', a: 'A 17-lesson beginner course with six hands-on labs that he wrote so his team can evaluate AI skills the way he does. It opens from his AI evaluation case study.' },
      { q: 'Does he test software that AI agents build?', a: 'Yes. He had an AI-built API test suite audited; it found tests that passed with the backend switched off, and he set four rules for the clean-up so that every red result counts.' },
    ],
  },
  {
    slug: 'ai-agents',
    name: 'AI agents and MCP',
    short: 'AI agents',
    colour: 'var(--c-ai)',
    art: 'board',
    title: 'AI agents, Claude Code and MCP: Mahmood Ahmad',
    description: 'Agentic tools Mahmood Ahmad specified and directed: a public Claude Code marketplace of 11 plugins and 41 skills, and Redline, a QA tool of 19 AI agents.',
    lead: 'I direct AI agents to build working tools: I decide, specify and review, and Claude Code writes the code. Every tool asks a person before it writes to a team’s tracker.',
    intro: [
      'My public Claude Code marketplace holds 11 plugins and 41 skills, each made for one real job, from release notes to filed bugs, and each installed with one command. Several bundle MCP servers, so a skill can reach the tracker, the design file or the browser it needs.',
      'Redline, started in a cross-division AI hackathon, runs 19 specialised agents that take a user story to test cases, automation, pipeline runs and structured bug reports.',
    ],
    practices: [
      { title: 'I decide; agents build', body: 'I own the problem, the requirements and the architecture trade-offs, and recommend what ships. AI agents write the code from my specifications.' },
      { title: 'Every write needs a yes', body: 'The tools show a dry run first and wait for explicit approval before writing to a team’s tracker.' },
      { title: 'MCP where the work lives', body: 'Plugins reach Azure DevOps, Figma, Playwright and MUI through MCP servers pinned to exact versions, under the user’s own sign-in.' },
      { title: 'Teach it to the team', body: 'I organised an AI hackathon on Claude Projects, Skills, MCP servers, agents and workflows, and created a 183-page handbook so the learning continues.' },
    ],
    evidence: ['claude-marketplace', 'qa-plugin', 'ai-qa-workbench', 'feature-intelligence', 'ai-foundations-hackathon', 'feature-explainer'],
    questions: [
      { q: 'What AI agent projects has Mahmood Ahmad made?', a: 'A public Claude Code marketplace of 11 plugins and 41 skills; Redline, a QA tool of 19 specialised agents; and Feature Intelligence, a plugin in development. He specifies and reviews them; AI agents write the code.' },
      { q: 'Does Mahmood Ahmad write the code himself?', a: 'No. He decides, specifies and reviews, and Claude Code writes the code. His part is the problem, the requirements, the architecture trade-offs and the review of every result.' },
      { q: 'Where is his public code?', a: 'The marketplace is public on GitHub at github.com/shironigun/marketplace, where anyone can add it to Claude Code with one command.' },
    ],
  },
  {
    slug: 'ai-quality-engineering',
    name: 'AI quality engineering',
    short: 'Quality',
    colour: 'var(--c-quality)',
    art: 'path',
    title: 'AI quality engineering and QA: Mahmood Ahmad',
    description: 'How Mahmood Ahmad leads quality: Quality Gates adopted by 3 other teams, about 40% less defect leakage by his tracking, and QA tools built to his specifications.',
    lead: 'I lead the QA team and set the quality bar features ship against, whether a person or an AI wrote the work: edge cases settled before the build, and a person’s yes before anything is filed.',
    intro: [
      'In 2024 I traced 68% of production bugs to incomplete acceptance criteria and designed Quality Gates around that finding: a Definition of Ready and a Definition of Done built into the sprint. By my own tracking, defect leakage fell by about 40% within two quarters, with zero critical defects across six sprints, and three other teams adopted the framework.',
      'Since then I have had AI agents build QA tools to my specifications: plugins that write test cases and Playwright specs in the team’s house style, file approved cases and bugs, and turn a failed test into a draft bug.',
    ],
    practices: [
      { title: 'Gates before the build', body: 'Ready asks whether a story can be built and tested without guessing; Done asks whether what was built is what was agreed. Work can’t enter a sprint, or leave it, without passing.' },
      { title: 'Tests at three levels', body: 'API tests at contract, endpoint and workflow level, each paired with its test case, so a failure says which kind of promise broke.' },
      { title: 'Audit AI-built tests', body: 'A suite AI agents wrote was run with the backend switched off. The tests that still passed were rebuilt under four rules.' },
      { title: 'Choose tools on evidence', body: 'I evaluated Postman’s full feature set and presented recommendations to the division; 5+ teams adopted it as their standard API testing tool.' },
    ],
    evidence: ['quality-gates', 'ai-test-suite-audit', 'api-testing', 'ui-testing', 'crm-bug-suite', 'postman-evaluation'],
    questions: [
      { q: 'What is Quality Gates?', a: 'A quality framework Mahmood Ahmad designed in 2024: a Definition of Ready and a Definition of Done built into the sprint. By his own tracking, defect leakage fell by about 40% within two quarters, and three other teams adopted it.' },
      { q: 'How does quality fit with his product work?', a: 'Leading the QA team is one of his responsibilities as an AI Product Analyst. Most escaped defects traced back to requirements, which is why he settles edge cases before the build.' },
      { q: 'Which QA tools has he made public?', a: 'The UI Testing, API Testing, Bug Suite and QA Toolkit plugins, and the QA Engineering plugin that runs the loop from user story to filed bug, all in his public Claude Code marketplace.' },
    ],
  },
];

export const areaBySlug = Object.fromEntries(areas.map((a) => [a.slug, a]));

// The areas a case study belongs to, so each story can link back to its area pages.
export const areasFor = (slug) => areas.filter((a) => a.evidence.includes(slug));

// Quick answers about him, shown on the About page and marked up for search. Facts only.
export const quickAnswers = [
  { q: 'Who is Mahmood Ahmad?', a: 'Mahmood Ahmad, known online as shironigun, is an AI Product Analyst on an enterprise dealership CRM at Perseus Group, part of Constellation Software. He leads AI feature definition, prototyping and evaluation, alongside the QA team.' },
  { q: 'What does he do?', a: 'Product work on AI features: discovery, requirements, prototypes and the release gate, plus AI evaluation and leading the QA team. He builds tools by directing AI agents: he decides, specifies and reviews, and Claude Code writes the code.' },
  { q: 'What has he made?', a: 'A public Claude Code marketplace of 11 plugins and 41 skills; Redline, a QA tool of 19 AI agents; the Skills Evals Lab course; and Quality Gates, a framework three other teams adopted. Every project has a case study on this site.' },
  { q: 'Where can I find his work?', a: 'On this site, on GitHub as shironigun (github.com/shironigun) and on LinkedIn (linkedin.com/in/shironigun).' },
];
