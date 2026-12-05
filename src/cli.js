import { createInterface } from 'node:readline/promises';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { TEMPLATES, findTemplate } from './templates.js';
import { draft } from './brief.js';
import { NETWORKS, pasteCommand, hasTaskmarketCli, post } from './post.js';
import { stats } from './stats.js';

function storeFile(io) {
  const dir = io.home || process.env.TASKMARKET_STARTER_HOME || join(homedir(), '.taskmarket-starter');
  return { dir, file: join(dir, 'last-answers.json') };
}

function loadSaved(io) {
  try { return JSON.parse(readFileSync(storeFile(io).file, 'utf8')); } catch { return {}; }
}

function saveAnswers(io, id, answers) {
  try {
    const { dir, file } = storeFile(io);
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify({ ...loadSaved(io), [id]: answers }, null, 2));
    return true;
  } catch { return false; }
}

const HELP = `taskmarket-starter: turn a first idea into a Taskmarket task

Usage
  taskmarket-starter                      list the five use-cases
  taskmarket-starter <use-case>           answer three questions, get a drafted task
  taskmarket-starter stats                measure it from public data

Use-cases
${TEMPLATES.map((t) => `  ${t.id.padEnd(12)} ${t.blurb}`).join('\n')}

Options
  --answer key=value   give an answer without being asked (repeat for each)
  --reward <n>         change the suggested reward (a number, in OUSD or USDC)
  --hours <n>          change the duration in hours
  --out <file>         where to save the brief (default taskmarket-draft-<use-case>.md)
  --network <name>     tempo or base: needed to post, and printed in the command
  --again              reuse your last answers for this use-case (press Enter to keep each)
  --no-save            do not remember the answers for --again
  --post               run \`taskmarket task create\` for you (asks first, spends the reward)
  --yes                skip the question before posting
  --json               print the draft as JSON and write nothing
  --chains <ids>       for stats: comma-separated chain ids (default 4217,8453)
  -h, --help           this text

Nothing is posted and nothing is spent unless you pass --post and confirm.
`;

export function parseArgs(argv) {
  const o = { _: [], answers: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const take = () => {
      if (i + 1 >= argv.length) throw new Error(`${a} needs a value.`);
      return argv[++i];
    };
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '--post') o.post = true;
    else if (a === '--yes' || a === '-y') o.yes = true;
    else if (a === '--json') o.json = true;
    else if (a === '--again') o.again = true;
    else if (a === '--no-save') o.noSave = true;
    else if (a === '--answer') {
      const kv = take();
      const k = kv.indexOf('=');
      if (k < 1) throw new Error('--answer needs key=value.');
      o.answers[kv.slice(0, k)] = kv.slice(k + 1);
    } else if (a === '--reward') o.reward = take();
    else if (a === '--hours') o.hours = take();
    else if (a === '--out') o.out = take();
    else if (a === '--network') o.network = take();
    else if (a === '--chains') o.chains = take();
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}. Try --help.`);
    else o._.push(a);
  }
  return o;
}

export function checkNumbers(o) {
  const out = {};
  if (o.reward !== undefined) {
    if (!/^\d+(\.\d{1,6})?$/.test(o.reward) || Number(o.reward) <= 0) throw new Error('--reward must be a positive number.');
    out.reward = o.reward;
  }
  if (o.hours !== undefined) {
    if (!/^\d+$/.test(o.hours) || +o.hours < 1 || +o.hours > 8760) throw new Error('--hours must be a whole number from 1 to 8760.');
    out.hours = +o.hours;
  }
  if (o.network !== undefined && !NETWORKS[o.network]) throw new Error('--network must be tempo or base.');
  return out;
}

// Reads lines one at a time. Lines that arrive early (piped input) are kept, not lost.
function lineReader(input) {
  const rl = createInterface({ input, terminal: false });
  const it = rl[Symbol.asyncIterator]();
  return {
    async question(prompt) {
      process.stdout.write(prompt);
      const { value, done } = await it.next();
      return done ? '' : value;
    },
    close: () => rl.close(),
  };
}

async function ask(rl, t, answers, previous = {}) {
  const out = { ...answers };
  for (const [i, qn] of t.questions.entries()) {
    if (out[qn.key]) continue;
    const prev = previous[qn.key];
    const hint = prev ? ' (Enter keeps your last answer)' : qn.optional ? ' (Enter to skip)' : '';
    process.stdout.write(`\n${i + 1}/3  ${qn.label}${hint}\n    ${prev ? `last: ${prev}` : `e.g. ${qn.example}`}\n`);
    const v = (await rl.question('    > ')).trim();
    out[qn.key] = v || prev || '';
  }
  return out;
}

function listUseCases(w) {
  w('Pick one:\n');
  for (const t of TEMPLATES) w(`  ${t.id.padEnd(12)} ${t.blurb}\n`);
  w('\nThen run: npx taskmarket-starter <use-case>\n');
}

export async function main(argv, io = {}) {
  const w = io.write || ((s) => process.stdout.write(s));
  const e = io.err || ((s) => process.stderr.write(s));
  let o;
  try {
    o = parseArgs(argv);
  } catch (err) {
    e(`${err.message}\n`);
    return 2;
  }
  const cmd = o._[0];
  if (o.help) {
    const t = cmd && findTemplate(cmd);
    if (t) {
      w(`${t.label}: ${t.blurb}\n\nMode ${t.mode}, ${t.hours} hours, suggested reward ${t.reward}\n\nThe three answers (pass any of them with --answer key=value):\n`);
      for (const qn of t.questions) w(`  ${qn.key.padEnd(10)} ${qn.label}${qn.optional ? ' (optional)' : ''}\n             e.g. ${qn.example}\n`);
      return 0;
    }
    w(HELP);
    return 0;
  }
  let reader = null;

  try {
    if (!cmd) { listUseCases(w); return 0; }

    if (cmd === 'stats') {
      const chains = o.chains ? o.chains.split(',').map((x) => +x.trim()) : undefined;
      const s = await stats({ chains, fetchFn: io.fetchFn });
      if (o.json) { w(JSON.stringify(s, null, 2) + '\n'); return 0; }
      const row = (k, v) => w(`  ${k.padEnd(48)}${v}\n`);
      w(`Tasks tagged ${s.tag} (public data, api.taskmarket.dev)\n`);
      row('starter tasks', s.starterTasks);
      row('distinct poster wallets', s.posterWallets);
      row('new posters (starter was their first task)', s.newPosterWallets);
      row(`...of those, a 2nd task within ${s.windowDays} days`, s.newPostersWithSecondTaskIn14Days);
      row('by status', JSON.stringify(s.byStatus));
      return 0;
    }

    const t = findTemplate(cmd);
    if (!t) { e(`No use-case called "${cmd}".\n\n`); listUseCases(e); return 2; }
    const nums = checkNumbers(o);

    let answers = o.answers;
    const previous = o.again ? loadSaved(io)[t.id] : undefined;
    if (o.again && !previous) {
      e(`No saved answers for ${t.id} yet. Run it once without --again first.\n`);
      return 2;
    }
    const missing = o.again || t.questions.some((qn) => !qn.optional && !answers[qn.key]);
    if (missing) {
      reader = lineReader(io.input || process.stdin);
      answers = await ask(reader, t, answers, previous || {});
    }

    let d;
    try { d = draft(t, answers, nums); } catch (err) {
      if (err.problems) err.message += '\nAnswer when asked, or pass --answer key=value.';
      throw err;
    }
    if (o.json) { w(JSON.stringify(d, null, 2) + '\n'); return 0; }

    const saved = o.noSave ? false : saveAnswers(io, t.id, answers);
    const file = o.out || `taskmarket-draft-${t.id}.md`;
    writeFileSync(file, d.description);
    w(`\n${'-'.repeat(60)}\n${d.description}${'-'.repeat(60)}\n`);
    w(`Saved the brief to ${file}\n\n`);
    w(`Mode        ${d.mode}\nDuration    ${d.hours} hours\nTags        ${d.tags.join(', ')}\n`);
    w(`Reward      ${d.reward} suggested (OUSD on Tempo, USDC on Base). You set the final figure with --reward.\n`);
    w(`Workers     ${d.requireVerified} only\n\n`);

    if (!o.post) {
      w('To post it, run this (it spends the reward from your Taskmarket wallet):\n\n');
      w(`  ${pasteCommand(d, { network: o.network, file })}\n\n`);
      if (!hasTaskmarketCli(io.bin)) {
        w('You do not have the CLI yet. One time setup:\n  npm i -g @lucid-agents/taskmarket\n  taskmarket init\n  taskmarket --network tempo deposit\n\n');
      }
      w('Or let this tool run it: add --post --network tempo (or base).\n');
      if (saved) w(`\nNeed the same kind of work again? Run: taskmarket-starter ${t.id} --again\n`);
      return 0;
    }

    if (!o.network) { e('--post needs --network tempo or --network base.\n'); return 2; }
    if (!hasTaskmarketCli(io.bin)) { e('The taskmarket CLI is not installed. Run: npm i -g @lucid-agents/taskmarket\n'); return 1; }
    const token = NETWORKS[o.network];
    if (!o.yes) {
      reader = reader || lineReader(io.input || process.stdin);
      const reply = await reader.question(`Post this ${d.mode} task and spend ${d.reward} ${token} on ${o.network}? Type "yes" to continue: `);
      if (reply.trim().toLowerCase() !== 'yes') { w('Not posted.\n'); return 0; }
    }
    return await post(d, { network: o.network, bin: io.bin, stdio: io.stdio });
  } catch (err) {
    e(`${err.message}\n`);
    return 2;
  } finally {
    if (reader) reader.close();
  }
}
