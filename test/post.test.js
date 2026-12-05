import test from 'node:test';
import assert from 'node:assert/strict';
import { createArgs, pasteCommand, shellQuote } from '../src/post.js';
import { draft } from '../src/brief.js';
import { SAMPLE } from './helpers.js';

test('createArgs matches the taskmarket CLI flags and keeps the brief as ONE argument', () => {
  const d = draft('research', SAMPLE.research);
  const args = createArgs(d, { network: 'tempo' });
  assert.deepEqual(args.slice(0, 3), ['--network', 'tempo', 'task']);
  assert.equal(args[3], 'create');
  const flag = (f) => args[args.indexOf(f) + 1];
  assert.equal(flag('--description'), d.description);
  assert.equal(flag('--mode'), 'bounty');
  assert.equal(flag('--duration'), '48');
  assert.equal(flag('--reward'), '5');
  assert.equal(flag('--tags'), 'src-starter,research');
  assert.equal(flag('--require-verified'), 'tap:identity:verified');
});

test('shellQuote keeps hostile text inert', () => {
  assert.equal(shellQuote("it's $(rm -rf ~)"), `'it'\\''s $(rm -rf ~)'`);
  assert.equal(shellQuote('src-starter,research'), 'src-starter,research');
});

test('the paste command reads the brief from the saved file and names the network', () => {
  const d = draft('csv-cleanup', SAMPLE['csv-cleanup']);
  const c = pasteCommand(d, { network: 'base', file: 'taskmarket-draft-csv-cleanup.md' });
  assert.match(c, /^taskmarket --network base task create --description "\$\(cat taskmarket-draft-csv-cleanup\.md\)" --mode claim --duration 48 --reward 4 --tags src-starter,csv-cleanup --require-verified tap:identity:verified$/);
  assert.match(pasteCommand(d, { file: 'a b.md' }), /--network '<tempo\|base>'/);
});
