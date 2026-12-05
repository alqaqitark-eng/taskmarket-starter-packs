// Regenerates examples/*.md from the real templates, so the examples cannot drift.
import { writeFileSync } from 'node:fs';
import { draft } from '../src/brief.js';

const ANSWERS = {
  research: {
    question: 'Which three invoicing tools do freelance designers in Germany use, and what do they cost?',
    decision: 'Which tool to try first for my own studio.',
    limits: 'Only sources from the last 12 months.',
  },
  'csv-cleanup': {
    source: 'https://raw.githubusercontent.com/example/data/main/contacts.csv',
    rules: 'Trim spaces, lowercase emails, drop rows with no email, keep the first of any duplicate email.',
    columns: 'name,email,country',
  },
  'trip-plan': {
    where: 'Lisbon, 4 days in May',
    who: 'Two adults, 600 EUR without flights',
    must: 'Walkable days, one day trip by train, no early mornings',
  },
  'code-review': {
    repo: 'https://github.com/example/app/pull/12',
    focus: 'Error handling, and anything that could lose user data.',
    run: 'npm install && npm test',
  },
  'data-check': {
    items: 'The 15 revenue figures in https://example.com/figures.csv',
    truth: 'The company\'s published annual report.',
    tolerance: 'Within 1 percent',
  },
};

for (const [id, a] of Object.entries(ANSWERS)) {
  const d = draft(id, a);
  const head = `<!-- Example output of: taskmarket-starter ${id}\n     mode ${d.mode} | ${d.hours} h | suggested reward ${d.reward} | tags ${d.tags.join(',')} | workers ${d.requireVerified} -->\n\n`;
  writeFileSync(new URL(`../examples/${id}.md`, import.meta.url), head + d.description);
}
console.log('wrote', Object.keys(ANSWERS).length, 'examples');
