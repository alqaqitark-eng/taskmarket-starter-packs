// Measures the starter from public data only: GET https://api.taskmarket.dev/api/tasks
// No keys, no wallet. Counts tasks that carry the tag src-starter.

export const API = 'https://api.taskmarket.dev/api/tasks';
export const TAG = 'src-starter';
export const CHAINS = { 4217: 'Tempo (OUSD)', 8453: 'Base (USDC)' };
const DAY = 86400000;

async function getJson(url, fetchFn) {
  const res = await fetchFn(url, { headers: { 'user-agent': 'taskmarket-starter/1.0', accept: 'application/json' } });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

async function listAll(params, fetchFn, maxPages = 30) {
  const out = [];
  let cursor = null;
  for (let i = 0; i < maxPages; i++) {
    const qs = new URLSearchParams({ limit: '100', ...params });
    if (cursor) qs.set('cursor', cursor);
    const page = await getJson(`${API}?${qs}`, fetchFn);
    out.push(...(page.tasks || []));
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return out;
}

// Pure part: given starter tasks and each wallet's own tasks, work out the numbers.
export function summarise(starterTasks, tasksByWallet, windowDays = 14) {
  const starters = starterTasks.filter((t) => (t.tags || []).includes(TAG));
  const byStatus = {};
  for (const t of starters) byStatus[t.status] = (byStatus[t.status] || 0) + 1;

  const wallets = new Map();
  for (const t of starters) {
    const w = t.requester.toLowerCase();
    const ts = Date.parse(t.createdAt);
    if (!wallets.has(w) || ts < wallets.get(w)) wallets.set(w, ts);
  }

  let newPosters = 0;
  let secondTask = 0;
  for (const [w, firstStarter] of wallets) {
    const own = (tasksByWallet[w] || [])
      .map((t) => Date.parse(t.createdAt))
      .sort((a, b) => a - b);
    const earliest = own.length ? own[0] : firstStarter;
    const isNew = earliest >= firstStarter - 1000; // the starter task was their first task
    if (isNew) newPosters++;
    const later = own.filter((ts) => ts > firstStarter && ts <= firstStarter + windowDays * DAY);
    if (isNew && later.length) secondTask++;
  }
  return {
    tag: TAG,
    starterTasks: starters.length,
    posterWallets: wallets.size,
    newPosterWallets: newPosters,
    newPostersWithSecondTaskIn14Days: secondTask,
    windowDays,
    byStatus,
  };
}

export async function stats({ chains = [4217, 8453], windowDays = 14, fetchFn = globalThis.fetch } = {}) {
  const starters = [];
  for (const chainId of chains) {
    starters.push(...(await listAll({ chainId: String(chainId), tags: TAG }, fetchFn)));
  }
  const wallets = [...new Set(starters.map((t) => t.requester.toLowerCase()))];
  const tasksByWallet = {};
  for (const w of wallets) {
    tasksByWallet[w] = [];
    for (const chainId of chains) {
      tasksByWallet[w].push(...(await listAll({ chainId: String(chainId), requester: w }, fetchFn, 5)));
    }
  }
  return summarise(starters, tasksByWallet, windowDays);
}
