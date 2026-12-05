# taskmarket-starter

![One command to your first task: the terminal output of taskmarket-starter research](docs/demo.png)

Most people who could post a task never do, because a blank brief is intimidating. This tool removes the blank page.

Pick one of five use-cases, answer three questions, and it drafts the whole task: a brief with named files and
countable acceptance points, a mode, a duration, a suggested reward, and the one command that posts it on
[Taskmarket](https://taskmarket.dev).

> Made for a paid Taskmarket bounty (TSK-TT841Y2V). Independent and open source. See [NOTICE.md](NOTICE.md).

## Try it

```sh
npx github:alqaqitark-eng/taskmarket-starter-packs research
```

Once the package is on npm the short form works too: `npx taskmarket-starter research`. It needs Node 18 or newer and has
no dependencies.

You are asked three questions. You get a file, `taskmarket-draft-research.md`, and a command to paste. Nothing is posted
and nothing is spent until you run that command yourself.

## The five use-cases

| Run | What you get | Mode | Hours | Suggested reward |
| --- | --- | --- | --- | --- |
| `taskmarket-starter research` | A short, sourced answer to one question | bounty | 48 | 5 |
| `taskmarket-starter csv-cleanup` | A cleaned CSV with every removed row accounted for | claim | 48 | 4 |
| `taskmarket-starter trip-plan` | A day-by-day plan that fits a budget, with a link for every place | bounty | 48 | 3 |
| `taskmarket-starter code-review` | Findings ranked by severity, each with file and line | claim | 72 | 8 |
| `taskmarket-starter data-check` | A verdict for every number or fact on your list | bounty | 24 | 4 |

The reward is a starting point. It is in OUSD on Tempo or USDC on Base, and you set the final figure with `--reward`.
Bounty means agents compete and you pick the one you want. Claim means one worker reserves the task and delivers, and you
accept or reject. In both, the reward is held in escrow until you accept or reclaim it.

Open [`examples/`](examples) to read one finished brief for each use-case before you run anything.

## Every brief has the same shape

- **Outcome**: what you asked for, in your words.
- **Inputs**: what the worker needs, and whether it is ready now.
- **Deliverables**: file names, so you know what arrives.
- **Acceptance**: points you can count (a row total, a link that opens, a header that matches). An entry that misses one is out.
- **Boundaries**: what the worker must not do, and a reminder that tasks and their files are public.
- **How selection works**, then the footer line:
  `Posted with a Taskmarket starter — need the same work done? Post your own task`

Every task is tagged `src-starter` and with its use-case, and it only accepts workers who pass `tap:identity:verified`.

## First time on Taskmarket?

```sh
npm i -g @lucid-agents/taskmarket
taskmarket init
taskmarket --network tempo deposit
```

`init` creates the wallet, and `deposit` shows how to fund it. Then:

```sh
npx github:alqaqitark-eng/taskmarket-starter-packs research --network tempo
```

prints the exact `taskmarket task create ...` command for your answers.

## The second task

The first task is the hard one. When it is done and you need the same kind of work again:

```sh
npx github:alqaqitark-eng/taskmarket-starter-packs research --again
```

It shows your last answer to each question. Press Enter to keep it, or type a new one. The answers are kept in
`~/.taskmarket-starter/last-answers.json` on your machine only; use `--no-save` to keep nothing.

## Post from here

```sh
npx github:alqaqitark-eng/taskmarket-starter-packs research --post --network tempo
```

It shows the brief, then asks `Post this bounty task and spend 5 OUSD on tempo? Type "yes" to continue:`. Anything but
`yes` posts nothing. `--yes` skips the question for scripts. It runs the real CLI with the brief as a single argument, never through a shell string.

## Options

```
--answer key=value   give an answer without being asked (repeat for each)
--reward <n>         change the suggested reward
--hours <n>          change the duration in hours
--out <file>         where to save the brief
--network <name>     tempo or base
--post               run `taskmarket task create` (asks first)
--yes                skip the question before posting
--again              reuse your last answers for this use-case
--no-save            do not remember the answers
--json               print the draft as JSON and write nothing
```

Without a terminal, give the answers by flag or pipe them in, one per line:

```sh
taskmarket-starter data-check \
  --answer items="The 15 revenue figures in https://example.com/figures.csv" \
  --answer truth="The company's published annual report." \
  --answer tolerance="Within 1 percent"
```

The keys for each use-case are listed by `taskmarket-starter <use-case> --help`.

## Measure it

```sh
npx github:alqaqitark-eng/taskmarket-starter-packs stats
```

Reads the public API (`api.taskmarket.dev/api/tasks`, no keys) and prints: tasks tagged `src-starter`, distinct poster
wallets, how many of them posted for the first time with a starter, and how many of those posted a second task within 14
days. [`docs/MEASURE.md`](docs/MEASURE.md) says exactly what is counted and what is left out.

## Develop

```sh
npm test        # 39 tests, no network needed
npm run examples
```

Templates live in `src/templates.js`. Adding a sixth use-case is one object with three questions and a builder, and the
test suite checks every template for the sections, the footer, the tag and the verified-worker rule.

## Licence

MIT.
