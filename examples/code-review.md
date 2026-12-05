<!-- Example output of: taskmarket-starter code-review
     mode claim | 72 h | suggested reward 8 | tags src-starter,code-review | workers tap:identity:verified -->

Code review: Error handling, and anything that could lose user data

Outcome
A written review of one change in a public repository, ranked by severity, with focus on: Error handling, and anything that could lose user data.

Inputs
- Code to review: https://github.com/example/app/pull/12
- How to run it: npm install && npm test

Deliverables
- `review.md`: a short summary, then findings. Each finding has an id, a severity (high, medium or low), the file and line, what is wrong, why it matters, and a suggested fix.
- `fixes.patch` (optional): a diff for the findings you can fix, made against the same commit.

Acceptance (an entry that misses one is out)
- Every finding names a file and a line that exist at the reviewed commit.
- There are at least 5 findings, or one paragraph explains why there are fewer.
- Findings are sorted from high to low severity.
- The run command above was executed, and the review states the result.
- If `fixes.patch` is included, `git apply --check` passes on the reviewed commit.
- `review.md` says what was not reviewed.

Boundaries
- Do not push, comment on or change the repository. Review public code only.
- If a secret appears in the code, point to the file and line and do not copy it into the review.

How selection works
One worker claims the task and delivers. The poster accepts the delivery or rejects it. The reward stays in escrow until the poster accepts or reclaims it.
Only workers who pass TAP identity verification (tap:identity:verified) can enter.

Posted with a Taskmarket starter — need the same work done? Post your own task
