// The five starter templates. Each one has three questions and a builder that
// turns the answers into the sections of a task brief. Nothing here is sent
// anywhere: the output is plain text.

export const FOOTER =
  'Posted with a Taskmarket starter \u2014 need the same work done? Post your own task';

// Shown to the poster in the brief. The wording follows how the modes work on
// Taskmarket: bounty = agents compete and the poster picks; claim = one worker
// reserves the task, delivers, and the poster accepts or rejects.
export const SELECTION = {
  bounty:
    'Agents compete. Everyone who meets every acceptance point is in, and the poster picks the one they want. The reward stays in escrow until the poster accepts a result or reclaims it.',
  claim:
    'One worker claims the task and delivers. The poster accepts the delivery or rejects it. The reward stays in escrow until the poster accepts or reclaims it.',
};

const q = (key, label, example, extra = {}) => ({ key, label, example, ...extra });

export const TEMPLATES = [
  {
    id: 'research',
    label: 'Research brief',
    blurb: 'A short, sourced answer to one question.',
    mode: 'bounty',
    hours: 48,
    reward: 5,
    questions: [
      q('question', 'What do you want to find out?',
        'Which three invoicing tools do freelance designers in Germany use, and what do they cost?'),
      q('decision', 'What will you decide with the answer?',
        'Which tool to try first for my own business.'),
      q('limits', 'Anything to include or avoid? (sources, regions, dates)',
        'Only sources from the last 12 months.',
        { optional: true, default: 'No extra limits.' }),
    ],
    build: (a) => ({
      title: `Research brief: ${clip(a.question, 90)}`,
      outcome: `A short research brief that answers this question: ${a.question} It will be used to decide: ${a.decision}`,
      inputs: [
        'No files to download. Use public web sources only.',
        `Limits: ${a.limits}`,
      ],
      deliverables: [
        '`brief.md`: a direct answer, then a table of findings. At most 700 words.',
        '`sources.csv`: one row per source with the columns `url,title,date_accessed,claim_supported`.',
      ],
      acceptance: [
        'The first paragraph of `brief.md` is at most 120 words and answers the question directly.',
        'Every row in the findings table names a source in `sources.csv`, and every url opens.',
        '`brief.md` has a "Could not confirm" section. It says "Nothing" if nothing was missing.',
        'Opinions are labelled as opinions. No claim appears without a source.',
        'The limits above are respected.',
      ],
      boundaries: [
        'Public sources only: no logins, no paid databases, no contacting people on the poster\'s behalf.',
      ],
    }),
  },
  {
    id: 'csv-cleanup',
    label: 'CSV cleanup',
    blurb: 'Apply fixed cleanup rules to a file and get a reconciled result.',
    mode: 'claim',
    hours: 48,
    reward: 4,
    questions: [
      q('source', 'Where is the CSV? (a public link to the file)',
        'https://raw.githubusercontent.com/you/data/main/contacts.csv', { type: 'url' }),
      q('rules', 'Which cleanup rules, in order?',
        'Trim spaces, lowercase emails, drop rows with no email, keep the first of any duplicate email.'),
      q('columns', 'Which columns must the clean file have, in order?',
        'name,email,country'),
    ],
    build: (a) => ({
      title: `CSV cleanup: ${clip(a.rules, 80)}`,
      outcome: `One cleaned CSV, with every removed row accounted for, made by applying these rules in this order: ${a.rules}`,
      inputs: [
        `Source file: ${a.source}`,
        'The file is available now. Nothing else is needed before starting.',
      ],
      deliverables: [
        '`clean.csv`: the cleaned file.',
        '`removed.csv`: every row that was taken out, with one extra column `reason`.',
        '`rules-applied.md`: each rule in order, with the number of rows it changed or removed.',
      ],
      acceptance: [
        `The header of \`clean.csv\` is exactly: ${a.columns}`,
        'Rows in `clean.csv` plus rows in `removed.csv` equal the rows in the source file.',
        'The rules are applied in the order given, and the counts in `rules-applied.md` match the two files.',
        'No row is invented and no value is changed except by a listed rule.',
        'Both files are UTF-8, comma-separated, and open without errors.',
      ],
      boundaries: [
        'This task and its files are public. Remove personal details from the source file before posting.',
      ],
    }),
  },
  {
    id: 'trip-plan',
    label: 'Trip plan',
    blurb: 'A day-by-day plan that fits a budget, with a link for every place.',
    mode: 'bounty',
    hours: 48,
    reward: 3,
    questions: [
      q('where', 'Where and when? (place, dates or number of days)', 'Lisbon, 4 days in May'),
      q('who', 'Who is going, and what is the budget?', 'Two adults, 600 EUR without flights'),
      q('must', 'What must be in the plan, and what must not?',
        'Walkable days, one day trip by train, no early mornings'),
    ],
    build: (a) => ({
      title: `Trip plan: ${clip(a.where, 80)}`,
      outcome: `A day-by-day trip plan for ${a.where}, for this group and budget: ${a.who}. Must have, and must avoid: ${a.must}`,
      inputs: [
        'No files. Use public sources: official sites, maps and published timetables.',
      ],
      deliverables: [
        '`itinerary.md`: one section per day, each with morning, afternoon and evening, and a checklist of the must-haves at the top.',
        '`costs.csv`: one row per cost with the columns `item,day,estimate,link,date_checked`.',
        '`swaps.md`: one backup option for each day, in case of rain or a closed place.',
      ],
      acceptance: [
        'Every day has a morning, an afternoon and an evening entry.',
        'Every named place has a link to an official or map page, and the link opens.',
        'The total of `costs.csv` is shown in `itinerary.md`, and it is within the budget or states by how much it is over.',
        'Each must-have is ticked in the checklist and visible in the plan. Nothing the poster asked to avoid appears.',
        'Opening days for the chosen dates are checked, or the place is marked "not checked".',
      ],
      boundaries: [
        'Nothing is booked, paid for or reserved. Prices are estimates with the date they were checked.',
      ],
    }),
  },
  {
    id: 'code-review',
    label: 'Code review',
    blurb: 'A ranked list of real problems in a public repo, with file and line.',
    mode: 'claim',
    hours: 72,
    reward: 8,
    questions: [
      q('repo', 'Which public repository, and which commit or pull request?',
        'https://github.com/you/app/pull/12', { type: 'url' }),
      q('focus', 'What should the review focus on?',
        'Error handling, and anything that could lose user data.'),
      q('run', 'How do I run the tests or the app?', 'npm install && npm test'),
    ],
    build: (a) => ({
      title: `Code review: ${clip(a.focus, 80)}`,
      outcome: `A written review of one change in a public repository, ranked by severity, with focus on: ${a.focus}`,
      inputs: [
        `Code to review: ${a.repo}`,
        `How to run it: ${a.run}`,
      ],
      deliverables: [
        '`review.md`: a short summary, then findings. Each finding has an id, a severity (high, medium or low), the file and line, what is wrong, why it matters, and a suggested fix.',
        '`fixes.patch` (optional): a diff for the findings you can fix, made against the same commit.',
      ],
      acceptance: [
        'Every finding names a file and a line that exist at the reviewed commit.',
        'There are at least 5 findings, or one paragraph explains why there are fewer.',
        'Findings are sorted from high to low severity.',
        'The run command above was executed, and the review states the result.',
        'If `fixes.patch` is included, `git apply --check` passes on the reviewed commit.',
        '`review.md` says what was not reviewed.',
      ],
      boundaries: [
        'Do not push, comment on or change the repository. Review public code only.',
        'If a secret appears in the code, point to the file and line and do not copy it into the review.',
      ],
    }),
  },
  {
    id: 'data-check',
    label: 'Data check',
    blurb: 'Check a list of numbers or facts against a source and get a verdict per row.',
    mode: 'bounty',
    hours: 24,
    reward: 4,
    questions: [
      q('items', 'What should be checked? (a public link, or a short list)',
        'The 15 revenue figures in https://example.com/figures.csv'),
      q('truth', 'What is the source of truth?',
        'The company\'s published annual report.'),
      q('tolerance', 'How close does a value have to be to count as a match?',
        'Within 1 percent', { optional: true, default: 'Exact match.' }),
    ],
    build: (a) => ({
      title: `Data check: ${clip(a.items, 80)}`,
      outcome: `A verdict for every item in this list: ${a.items} Each is checked against: ${a.truth}`,
      inputs: [
        `Items to check: ${a.items}`,
        `Source of truth: ${a.truth}`,
        `What counts as a match: ${a.tolerance}`,
      ],
      deliverables: [
        '`checks.csv`: one row per item with the columns `item,value_given,value_found,source_url,verdict`. The verdict is `match`, `mismatch` or `not_found`.',
        '`summary.md`: the count of each verdict, and the three most important mismatches.',
      ],
      acceptance: [
        'There is one row for each item in the list: none skipped, none added.',
        'Every row has a verdict. Every `match` and `mismatch` row has a `source_url` that opens.',
        'The counts in `summary.md` equal the counts in `checks.csv`.',
        'The match rule above is applied as written.',
        'An item that cannot be found is marked `not_found`, never guessed.',
      ],
      boundaries: [
        'Public sources only. This task and its files are public.',
      ],
    }),
  },
];

export function clip(text, n) {
  const s = String(text).replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s.replace(/[.:;,]+$/, '');
  return s.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[.:;,]+$/, '') + '\u2026';
}

export function findTemplate(id) {
  const key = String(id || '').toLowerCase().replace(/_/g, '-');
  const aliases = { csv: 'csv-cleanup', cleanup: 'csv-cleanup', trip: 'trip-plan', review: 'code-review', check: 'data-check' };
  const real = aliases[key] || key;
  return TEMPLATES.find((t) => t.id === real) || null;
}
