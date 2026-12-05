import { spawn, spawnSync } from 'node:child_process';

export const NETWORKS = { tempo: 'OUSD', base: 'USDC' };

// The argument list for `taskmarket`, as an array (never joined into a shell string).
export function createArgs(d, { network, descriptionArg }) {
  return [
    '--network', network,
    'task', 'create',
    '--description', descriptionArg ?? d.description,
    '--mode', d.mode,
    '--duration', String(d.hours),
    '--reward', String(d.reward),
    '--tags', d.tags.join(','),
    '--require-verified', d.requireVerified,
  ];
}

export function shellQuote(s) {
  return /^[A-Za-z0-9_@%+=:,./-]+$/.test(s) ? s : `'${String(s).replace(/'/g, `'\\''`)}'`;
}

// The same command as one line you can paste. The brief is read from a file.
export function pasteCommand(d, { network, file }) {
  const args = createArgs(d, { network: network || '<tempo|base>', descriptionArg: '$(cat ' + shellQuote(file) + ')' });
  return 'taskmarket ' + args.map((a) => (a.startsWith('$(cat ') ? `"${a}"` : shellQuote(a))).join(' ');
}

export function hasTaskmarketCli(bin) {
  bin = bin || 'taskmarket';
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  return r.status === 0 ? String(r.stdout).trim() : null;
}

// Runs the real CLI. This spends the reward, so the caller must have asked first.
export function post(d, { network, bin, stdio = 'inherit' }) {
  bin = bin || 'taskmarket';
  if (!NETWORKS[network]) throw new Error('--network must be tempo or base.');
  return new Promise((resolve, reject) => {
    const p = spawn(bin, createArgs(d, { network }), { stdio });
    p.on('error', reject);
    p.on('close', (code) => resolve(code));
  });
}
