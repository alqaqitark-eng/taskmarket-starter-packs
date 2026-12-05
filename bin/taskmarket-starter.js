#!/usr/bin/env node
import { main } from '../src/cli.js';

// A closed pipe (for example `| head`) is not an error.
process.stdout.on('error', (e) => {
  if (e.code === 'EPIPE') process.exit(0);
  throw e;
});

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
