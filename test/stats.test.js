import test from 'node:test';
import assert from 'node:assert/strict';
import { summarise, stats } from '../src/stats.js';

const A = '0xAaaa000000000000000000000000000000000001';
const B = '0xBbbb000000000000000000000000000000000002';
const C = '0xCccc000000000000000000000000000000000003';
const day = (n) => new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString();
const st = (requester, n, status = 'open') => ({ requester, createdAt: day(n), status, tags: ['src-starter', 'research'] });

test('counts starter tasks, new posters and second tasks within 14 days', () => {
  const starters = [st(A, 0), st(B, 1, 'completed'), st(C, 2), { requester: C, createdAt: day(3), status: 'open', tags: ['other'] }];
  const own = {
    [A.toLowerCase()]: [{ createdAt: day(0) }, { createdAt: day(9) }],          // new, second task on day 9: counts
    [B.toLowerCase()]: [{ createdAt: day(-30) }, { createdAt: day(1) }],         // had a task before: not new
    [C.toLowerCase()]: [{ createdAt: day(2) }, { createdAt: day(20) }],          // new, second task after 14 days: no
  };
  const s = summarise(starters, own);
  assert.equal(s.starterTasks, 3);
  assert.equal(s.posterWallets, 3);
  assert.equal(s.newPosterWallets, 2);
  assert.equal(s.newPostersWithSecondTaskIn14Days, 1);
  assert.deepEqual(s.byStatus, { open: 2, completed: 1 });
});

test('stats() pages through the public API and queries each wallet once per chain', async () => {
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(url);
    const u = new URL(url);
    let body = { tasks: [], hasMore: false };
    if (u.searchParams.get('tags') === 'src-starter' && u.searchParams.get('chainId') === '4217') {
      body = u.searchParams.get('cursor')
        ? { tasks: [st(B, 1)], hasMore: false }
        : { tasks: [st(A, 0)], hasMore: true, nextCursor: 'c1' };
    } else if (u.searchParams.get('requester')) {
      body = { tasks: [{ createdAt: day(0) }], hasMore: false };
    }
    return { ok: true, json: async () => body };
  };
  const s = await stats({ fetchFn });
  assert.equal(s.starterTasks, 2);
  assert.equal(s.newPosterWallets, 1); // B has an earlier task of its own
  assert.ok(calls.every((c) => c.startsWith('https://api.taskmarket.dev/api/tasks?')));
  assert.equal(calls.filter((c) => c.includes('requester=')).length, 4); // 2 wallets x 2 chains
});

test('an API error is reported, not swallowed', async () => {
  await assert.rejects(stats({ fetchFn: async () => ({ ok: false, status: 503 }) }), /503/);
});
