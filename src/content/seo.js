// What search engines and link previews show for each page: the title and the description.
// One place for all of it, so every page has its own and none repeats another. The build
// (scripts/route-pages.mjs) writes these into each page's head; scripts/seo-check.mjs fails the
// build on a missing, duplicate or overlong one.
//
// Rules: under 60 characters for a title and 160 for a description; no location; the employer as
// "Perseus Group, Constellation Software"; his title is AI Product Analyst, and other roles appear
// only as topics. Case studies use their own summary unless it is too long, then the line below.

export const pageMeta = {
  '/': {
    title: 'Mahmood Ahmad (shironigun): AI Product Analyst',
    description: 'Mahmood Ahmad, AI Product Analyst at Perseus Group, Constellation Software: AI product definition, AI evaluation and quality for an enterprise dealership CRM.',
  },
  '/projects': {
    title: 'Projects: Mahmood Ahmad, AI Product Analyst',
    description: 'Every project Mahmood Ahmad has worked on, as a board: AI features, AI evaluation, Claude Code plugins, quality frameworks and design work, each with its status.',
  },
  '/case-studies': {
    title: 'Case studies: Mahmood Ahmad, AI Product Analyst',
    description: 'Case studies by Mahmood Ahmad: the problem, the approach and the outcome, with a clear split between what he decided, what AI built and what the team delivered.',
  },
  '/about': {
    title: 'About Mahmood Ahmad, AI Product Analyst',
    description: 'Mahmood Ahmad (shironigun), AI Product Analyst at Perseus Group, Constellation Software: experience, certifications, skills, recognition and quick answers.',
  },
  '/journey': {
    title: 'Career journey: Mahmood Ahmad',
    description: 'Mahmood Ahmad’s path from UX design and QA to AI product work: roles, promotions, projects, talks and awards, dated from 2021 to today.',
  },
  '/how-i-work': {
    title: 'How I work: Mahmood Ahmad, AI Product Analyst',
    description: 'How Mahmood Ahmad works: an operating model from discovery to release, requirements with an edge-case check, design review, and AI agents that ask before they write.',
  },
  '/contact': {
    title: 'Contact Mahmood Ahmad',
    description: 'Contact Mahmood Ahmad, AI Product Analyst, about AI product work, AI evaluation, quality and agentic delivery: email, LinkedIn and GitHub.',
  },
  '/writing': {
    title: 'Writing and talks: Mahmood Ahmad',
    description: 'Articles, talks, courses and documents by Mahmood Ahmad on acceptance criteria, moving from QA to product, AI evaluation, Claude and API testing.',
  },
};

// Case-study descriptions where the on-site summary runs past 160 characters.
export const caseStudyDescriptions = {
  'ai-qa-workbench': 'Redline: a QA tool of 19 AI agents, specified by Mahmood Ahmad, that takes a user story to test cases, automation, pipeline runs and bug reports.',
  'beacon': 'Beacon: a board analytics dashboard for Azure DevOps by Mahmood Ahmad. Every number recomputes from your filters, and any view exports as one offline file.',
  'ai-foundations-hackathon': 'An AI hackathon Mahmood Ahmad organised and led: foundations sessions, nine project briefs for ten participants, working demos and a 183-page handbook.',
  'claude-marketplace': 'Mahmood Ahmad’s public Claude Code marketplace: 11 plugins and 41 skills, each made for one real job and installed with a single command.',
  'feature-guides': 'A how-to standard, a build tool that checks every guide against it, and a complete guide for an AI feature, revised with the support team.',
  'promo-films': 'Promo films for TargetCRM, also offered as Notify360: an enterprise promo, an app-store cut and a story film, rebuilt from the real product UI with demo data.',
  'ui-testing': 'Two UI testing skills: one writes click-by-click test cases and runnable Playwright specs, in both directions; the other files approved cases in the tracker.',
  'feature-explainer': 'One line about a feature becomes a researched, multi-page visual explainer, written for its reader: product, QA, design, developers, sales or everyone.',
  'feature-intelligence': 'A plugin in development that turns a feature’s stories, documents, notes and code into one traceable model, with a source quote on every statement.',
};

// What the person is known for, as topics (not titles). Used in structured data and llms.txt.
export const knowsAbout = [
  'AI product management',
  'AI evaluation',
  'LLM evaluation',
  'AI agents',
  'Model Context Protocol',
  'Claude Code',
  'Product management',
  'Business analysis',
  'Software quality engineering',
  'Test automation',
  'Scrum',
];
