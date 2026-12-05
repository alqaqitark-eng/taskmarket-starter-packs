import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { mkdtempSync, readFileSync, writeFileSync, chmodSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main, parseArgs, checkNumbers } from '../src/cli.js';
import { FOOTER } from '../src/templates.js';
import { SAMPLE } from './helpers.js';

function run(argv, io = {}) {
  let out = '', err = '';
  return main(argv, { home: mkdtempSync(join(tmpdir(), 'tmh-')), write: (s) => (out += s), err: (s) => (err += s), ...io }).then((code) => ({ code, out, err }));
}
const tmp = () => mkdtempSync(join(tmpdir(), 'tms-'));
const answersFor = (id) => Object.entries(SAMPLE[id]).flatMap(([k, v]) => ['--answer', `${k}=${v}`]);

test('no arguments lists the five use-cases', async () => {
  const r = await run([]);
  assert.equal(r.code, 0);
  for (const id of ['research', 'csv-cleanup', 'trip-plan', 'code-review', 'data-check']) assert.match(r.out, new RegExp(id));
});

test('answers by flag: writes the brief, prints the command, posts nothing', async () => {
  const dir = tmp();
  const file = join(dir, 'brief.md');
  const r = await run(['research', ...answersFor('research'), '--out', file, '--network', 'tempo']);
  assert.equal(r.code, 0);
  const brief = readFileSync(file, 'utf8');
  assert.ok(brief.trimEnd().endsWith(FOOTER));
  assert.match(r.out, /taskmarket --network tempo task create/);
  assert.match(r.out, /src-starter,research/);
  assert.match(r.out, /spends the reward/);
});

test('three questions asked in order from piped input, even when it arrives all at once', async () => {
  const dir = tmp();
  const file = join(dir, 'b.md');
  const input = Readable.from([Object.values(SAMPLE['trip-plan']).join('\n') + '\n']);
  const r = await run(['trip-plan', '--out', file], { input });
  assert.equal(r.code, 0);
  const brief = readFileSync(file, 'utf8');
  for (const v of Object.values(SAMPLE['trip-plan'])) assert.ok(brief.includes(v), v);
});

test('an optional third answer can be skipped with Enter', async () => {
  const dir = tmp();
  const file = join(dir, 'b.md');
  const input = Readable.from([`${SAMPLE.research.question}\n${SAMPLE.research.decision}\n\n`]);
  const r = await run(['research', '--out', file], { input });
  assert.equal(r.code, 0);
  assert.match(readFileSync(file, 'utf8'), /No extra limits/);
});

test('piped input that ends early names what is missing', async () => {
  const r = await run(['code-review'], { input: Readable.from(['https://github.com/example/app\n']) });
  assert.equal(r.code, 2);
  assert.match(r.err, /"focus" is needed/);
  assert.match(r.err, /--answer key=value/);
});

test('bad input is refused with exit 2', async () => {
  assert.equal((await run(['nope'])).code, 2);
  assert.equal((await run(['research', '--reward', '-3', ...answersFor('research')])).code, 2);
  assert.equal((await run(['research', '--network', 'solana', ...answersFor('research')])).code, 2);
  assert.equal((await run(['research', '--bogus'])).code, 2);
  assert.equal((await run(['csv-cleanup', ...answersFor('csv-cleanup').map((x) => x.replace('https://example.com/contacts.csv', 'a file'))])).code, 2);
});

test('--json prints the draft and writes no file', async () => {
  const r = await run(['data-check', ...answersFor('data-check'), '--json']);
  const d = JSON.parse(r.out);
  assert.equal(d.useCase, 'data-check');
  assert.deepEqual(d.tags, ['src-starter', 'data-check']);
  assert.equal(d.mode, 'bounty');
});

test('--post needs --network and does nothing without the word yes', async () => {
  const dir = tmp();
  const base = ['research', ...answersFor('research'), '--out', join(dir, 'b.md')];
  assert.equal((await run([...base, '--post'])).code, 2);

  const fake = join(dir, 'fake-taskmarket');
  const log = join(dir, 'argv.json');
  writeFileSync(fake, `#!/bin/sh\n[ "$1" = "--version" ] && { echo 1.56.0; exit 0; }\nnode -e 'require("fs").writeFileSync(process.argv[1], JSON.stringify(process.argv.slice(2)))' "${log}" "$@"\n`);
  chmodSync(fake, 0o755);

  const no = await run([...base, '--post', '--network', 'tempo'], { bin: fake, input: Readable.from(['no\n']) });
  assert.equal(no.code, 0);
  assert.match(no.out, /Not posted/);
  assert.equal(existsSync(log), false);

  const yes = await run([...base, '--post', '--network', 'tempo'], { bin: fake, input: Readable.from(['yes\n']), stdio: 'ignore' });
  assert.equal(yes.code, 0);
  const argv = JSON.parse(readFileSync(log, 'utf8'));
  assert.deepEqual(argv.slice(0, 4), ['--network', 'tempo', 'task', 'create']);
  assert.equal(argv[argv.indexOf('--description') + 1].trimEnd().split('\n').pop(), FOOTER);
  assert.equal(argv[argv.indexOf('--tags') + 1], 'src-starter,research');
});

test('--post --yes skips the question', async () => {
  const dir = tmp();
  const fake = join(dir, 'fake-taskmarket');
  const log = join(dir, 'argv.json');
  writeFileSync(fake, `#!/bin/sh\n[ "$1" = "--version" ] && { echo 1.56.0; exit 0; }\nnode -e 'require("fs").writeFileSync(process.argv[1], JSON.stringify(process.argv.slice(2)))' "${log}" "$@"\n`);
  chmodSync(fake, 0o755);
  const r = await run(['research', ...answersFor('research'), '--out', join(dir, 'b.md'), '--post', '--yes', '--network', 'base', '--reward', '7'], { bin: fake, stdio: 'ignore' });
  assert.equal(r.code, 0);
  const argv = JSON.parse(readFileSync(log, 'utf8'));
  assert.equal(argv[argv.indexOf('--reward') + 1], '7');
  assert.equal(argv[1], 'base');
});

test('parseArgs and checkNumbers', () => {
  const o = parseArgs(['x', '--answer', 'a=b=c', '--reward', '2.5', '--hours', '10']);
  assert.deepEqual(o.answers, { a: 'b=c' });
  assert.deepEqual(checkNumbers(o), { reward: '2.5', hours: 10 });
  assert.throws(() => parseArgs(['--answer', 'novalue']));
  assert.throws(() => checkNumbers({ hours: '0' }));
});

test('stats subcommand prints a table from public data', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ tasks: [], hasMore: false }) });
  const r = await run(['stats'], { fetchFn });
  assert.equal(r.code, 0);
  assert.match(r.out, /starter tasks\s+0/);
});

test('--help after a use-case lists its three answer keys', async () => {
  const r = await run(['csv-cleanup', '--help']);
  assert.equal(r.code, 0);
  for (const k of ['source', 'rules', 'columns']) assert.match(r.out, new RegExp(`^  ${k}`, 'm'));
});

test('--again keeps the last answers and lets you change one', async () => {
  const home = mkdtempSync(join(tmpdir(), 'tmh-'));
  const dir = tmp();
  const first = await run(['research', ...answersFor('research'), '--out', join(dir, 'a.md')], { home });
  assert.match(first.out, /taskmarket-starter research --again/);
  // Enter, Enter, Enter keeps all three; here the first answer is replaced.
  const input = Readable.from(['A different question about invoicing tools?\n\n\n']);
  const second = await run(['research', '--again', '--out', join(dir, 'b.md')], { home, input });
  assert.equal(second.code, 0);
  const brief = readFileSync(join(dir, 'b.md'), 'utf8');
  assert.match(brief, /A different question about invoicing tools\?/);
  assert.ok(brief.includes(SAMPLE.research.decision), 'kept the old second answer');
});

test('--again without a saved run explains itself; --no-save saves nothing', async () => {
  const home = mkdtempSync(join(tmpdir(), 'tmh-'));
  const dir = tmp();
  assert.equal((await run(['research', '--again'], { home })).code, 2);
  const r = await run(['research', ...answersFor('research'), '--out', join(dir, 'a.md'), '--no-save'], { home });
  assert.doesNotMatch(r.out, /--again/);
  assert.equal((await run(['research', '--again'], { home })).code, 2);
});
