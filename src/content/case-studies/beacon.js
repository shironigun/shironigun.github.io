// Beacon, the board analytics dashboard. His own project (Creator), built for a support board in Azure
// DevOps, then handed to the team to run. The public demo and repository use fictional data (a made-up
// company). Content rules: never name the real board, org, employer, product or location; "the team"
// generically. Core engineering rule: no server-side aggregation — every number comes from
// frontend/src/lib/metrics.ts over the filtered tickets. Tagline: "Board analytics that follow your filters."
export default {
  updated: 'December 2026',
  body: [
    { p: 'The team ran its week off a board report. It looked right, and it was wrong: it added its numbers up on the server, so the Type filter at the top of it changed nothing. A figure you cannot refilter is a figure you cannot trust.' },
    { p: 'I built Beacon to fix that, then handed it to the team to run. It pulls the board once, and after that every number recomputes from whatever you filter, in your browser. Any view downloads as a single HTML file that still works offline, with its filters intact.' },

    { video: '/videos/beacon-promo.mp4', title: 'Beacon walkthrough', poster: '/videos/beacon-promo-poster.jpg', caption: 'How many defects are still open, who is carrying the most, whether we close faster than we open — every number following the filters. 3 min 24 s, demo data.' },

    { h2: 'At a glance' },
    { ol: [
      'I traced the old report’s blind spot to server-side aggregation: it summed before it filtered, so the toggles were decoration.',
      'I rebuilt it the other way round: pull the raw tickets once, then derive every figure from the filtered set in the browser.',
      'I made any view export as one self-contained HTML file that opens offline with its filters still working.',
      'I handed it over for the team to run, on a least-privilege read-only connection, with a public demo on fictional data.',
    ] },
    { numbers: [['1', 'board pull, then every number is local'], ['0', 'server-side aggregation'], ['1 file', 'a whole view, offline'], ['Read', 'the only Azure DevOps scope it needs']] },

    { h2: 'The report you could not question' },
    { p: 'Board reporting usually means exporting to a spreadsheet and rebuilding the same charts each week. The report Beacon replaced had a quieter problem: because it aggregated on the server, its toggles moved nothing. You could not ask it a question it had not been built to answer.' },
    { quote: 'A number you cannot refilter is a number you cannot trust.' },

    { h2: 'Every number follows the filters' },
    { p: 'Beacon pulls the whole board once with a WIQL query, then keeps the raw tickets. Five filters — timeframe, type, member, state and product — drive everything, and every figure recomputes from the filtered set: open and closed counts, time to close, the backlog trend, who owns what, and the feature areas the work falls into. The median sits beside the mean, so a few old items cannot skew time to close.' },
    { p: 'Each card can show the exact WIQL query behind its numbers, so anyone can check a figure against Azure DevOps. A freshness marker turns red when the snapshot is more than a day old. An optional AI summary covers themes, risks and wins, and runs only when you ask it to.' },

    { h2: 'Built to be trusted' },
    { list: [
      'No server-side aggregation: the server stores and serves tickets; every number is computed in the browser, from the filtered set.',
      'One bundle for both modes: the live app and the offline HTML export are the same build, so they cannot drift apart.',
      'Least privilege: it reads Azure DevOps with a Work Items (Read) token and never writes back.',
      'Secrets stay put: the token and the optional AI key are masked in the interface and are never written into an export or a log.',
      'Storage that scales down: JSON files for one person on a laptop, PostgreSQL for a hosted team, chosen by configuration.',
    ] },

    { h2: 'Where it is now' },
    { p: 'Beacon is live and running for the team. A public demo, on fictional data, shows the whole dashboard with its filters and the offline export. The code is a Python and React app that runs locally or in containers.' },

    { h2: 'What I learned' },
    { quote: 'Put the arithmetic where the filters are, and every view answers a question instead of posing one.' },
    { p: 'The failure of the old report was not its charts; it was where it did the counting. Moving the arithmetic to the filtered data turned a static weekly deck into something you can interrogate.' },
    { p: 'And the same build serving the live app and the offline file is what keeps them honest: there is no second code path to drift.' },
    { link: { to: '/case-studies/ai-qa-workbench', text: 'Redline, the QA workbench I built' } },
  ],
};
