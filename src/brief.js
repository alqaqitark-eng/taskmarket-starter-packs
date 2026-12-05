import { FOOTER, SELECTION, findTemplate } from './templates.js';

export const TAP_LINE =
  'Only workers who pass TAP identity verification (tap:identity:verified) can enter.';

const MAX_ANSWER = 400;

export function normaliseAnswers(template, raw) {
  const out = {};
  const problems = [];
  for (const qn of template.questions) {
    let v = raw[qn.key];
    v = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
    if (!v && qn.optional) v = qn.default;
    if (!v) {
      problems.push(`"${qn.key}" is needed: ${qn.label}`);
      continue;
    }
    if (v.length < 3) problems.push(`"${qn.key}" is too short.`);
    if (v.length > MAX_ANSWER) problems.push(`"${qn.key}" is ${v.length} characters; the limit is ${MAX_ANSWER}.`);
    if (qn.type === 'url' && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(v)) {
      problems.push(`"${qn.key}" must be a public http(s) link.`);
    }
    out[qn.key] = v;
  }
  if (problems.length) {
    const e = new Error(problems.join('\n'));
    e.problems = problems;
    throw e;
  }
  return out;
}

export function formatReward(n) {
  return String(n);
}

// Returns everything needed to post: the brief text and the task settings.
export function draft(useCase, rawAnswers, opts = {}) {
  const t = typeof useCase === 'string' ? findTemplate(useCase) : useCase;
  if (!t) throw new Error(`Unknown use-case "${useCase}".`);
  const a = normaliseAnswers(t, rawAnswers);
  const b = t.build(a);
  const reward = opts.reward ?? t.reward;
  const hours = opts.hours ?? t.hours;
  const tags = ['src-starter', t.id];

  const lines = [];
  lines.push(b.title, '');
  lines.push('Outcome', b.outcome, '');
  lines.push('Inputs', ...b.inputs.map((x) => `- ${x}`), '');
  lines.push('Deliverables', ...b.deliverables.map((x) => `- ${x}`), '');
  lines.push('Acceptance (an entry that misses one is out)', ...b.acceptance.map((x) => `- ${x}`), '');
  lines.push('Boundaries', ...b.boundaries.map((x) => `- ${x}`), '');
  lines.push('How selection works', SELECTION[t.mode], TAP_LINE, '');
  lines.push(FOOTER);
  const description = lines.join('\n') + '\n';

  return {
    useCase: t.id,
    label: t.label,
    mode: t.mode,
    hours,
    reward,
    tags,
    requireVerified: 'tap:identity:verified',
    title: b.title,
    description,
  };
}
