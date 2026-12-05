import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, FOOTER, findTemplate } from '../src/templates.js';
import { draft, normaliseAnswers } from '../src/brief.js';
import { SAMPLE } from './helpers.js';

test('there are exactly the five promised use-cases', () => {
  assert.deepEqual(TEMPLATES.map((t) => t.id).sort(),
    ['code-review', 'csv-cleanup', 'data-check', 'research', 'trip-plan']);
  for (const t of TEMPLATES) assert.equal(t.questions.length, 3, `${t.id} asks three questions`);
});

for (const t of TEMPLATES) {
  test(`${t.id}: brief has every section, the footer line, the tag and the verified-worker rule`, () => {
    const d = draft(t.id, SAMPLE[t.id]);
    for (const h of ['Outcome', 'Inputs', 'Deliverables', 'Acceptance', 'Boundaries', 'How selection works']) {
      assert.match(d.description, new RegExp(`^${h}`, 'm'), h);
    }
    assert.equal(d.description.trimEnd().split('\n').pop(), FOOTER);
    assert.equal(FOOTER, 'Posted with a Taskmarket starter \u2014 need the same work done? Post your own task');
    assert.ok(d.tags.includes('src-starter'));
    assert.equal(d.requireVerified, 'tap:identity:verified');
    assert.match(d.description, /tap:identity:verified/);
    assert.ok(d.description.length < 10000, 'fits the 10,000 character limit');
    assert.ok(d.reward > 0 && d.hours > 0);
  });

  test(`${t.id}: every answer appears in the brief and nothing is left as a placeholder`, () => {
    const d = draft(t.id, SAMPLE[t.id]);
    for (const v of Object.values(SAMPLE[t.id])) assert.ok(d.description.includes(v), v);
    assert.doesNotMatch(d.description, /\{|\}|undefined|<[a-z-]+>/);
  });
}

test('acceptance points are checkable: none uses vague words', () => {
  for (const t of TEMPLATES) {
    const d = draft(t.id, SAMPLE[t.id]);
    assert.doesNotMatch(d.description, /\b(high quality|nice|good looking|as needed|etc\.)\b/i, t.id);
  }
});

test('no income, profit or investment framing and no banned words in any brief', () => {
  const banned = /(revolutionary|game-changing|10x|passive income|guaranteed|profit|returns|investment|airdrop)/i;
  for (const t of TEMPLATES) assert.doesNotMatch(draft(t.id, SAMPLE[t.id]).description, banned, t.id);
});

test('optional answers fall back to their default', () => {
  const d = draft('research', SAMPLE.research);
  assert.match(d.description, /Limits: No extra limits\./);
  const d2 = draft('data-check', SAMPLE['data-check']);
  assert.match(d2.description, /Exact match\./);
});

test('missing, short, long and non-url answers are refused with a clear message', () => {
  const t = findTemplate('csv-cleanup');
  assert.throws(() => normaliseAnswers(t, {}), /"source" is needed/);
  assert.throws(() => normaliseAnswers(t, { ...SAMPLE['csv-cleanup'], source: 'my file' }), /public http\(s\) link/);
  assert.throws(() => normaliseAnswers(t, { ...SAMPLE['csv-cleanup'], rules: 'x'.repeat(401) }), /limit is 400/);
  assert.throws(() => normaliseAnswers(t, { ...SAMPLE['csv-cleanup'], columns: 'a' }), /too short/);
});

test('whitespace and newlines in answers are collapsed', () => {
  const d = draft('research', { ...SAMPLE.research, question: '  Which\n\n tools   exist?  ' });
  assert.match(d.description, /Which tools exist\?/);
});

test('reward and hours can be overridden', () => {
  const d = draft('trip-plan', SAMPLE['trip-plan'], { reward: '12', hours: 24 });
  assert.equal(d.reward, '12');
  assert.equal(d.hours, 24);
});

test('aliases resolve', () => {
  assert.equal(findTemplate('csv').id, 'csv-cleanup');
  assert.equal(findTemplate('code_review').id, 'code-review');
  assert.equal(findTemplate('nope'), null);
});

test('title is short enough to read in a list', () => {
  for (const t of TEMPLATES) {
    const d = draft(t.id, SAMPLE[t.id]);
    assert.ok(d.title.length <= 120, `${t.id}: ${d.title.length}`);
  }
});
