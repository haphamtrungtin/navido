import { execFileSync } from 'node:child_process';
import { mkdirSync, openSync, closeSync, renameSync } from 'node:fs';
const target = process.argv[2];
const projects = {
  local: ['--env-file', '.env.compose'],
  vps: [
    '-p',
    'navido-public',
    '--env-file',
    '.env.vps',
    '-f',
    'compose.yaml',
    '-f',
    'compose.vps.yaml',
  ],
};
if (!Object.hasOwn(projects, target)) throw Error('Choose local or vps');
const compose = ['compose', ...projects[target], 'exec', '-T', 'db'];
mkdirSync('backups', { recursive: true, mode: 0o700 });
const name =
  'backups/' +
  target +
  '-' +
  new Date().toISOString().replace(/[:.]/g, '-') +
  '.dump';
const part = name + '.partial';
const out = openSync(part, 'wx', 0o600);
try {
  execFileSync(
    'docker',
    [
      ...compose,
      'pg_dump',
      '-U',
      'postgres',
      '-d',
      'navido',
      '-Fc',
      '--exclude-table-data=ops.sessions',
    ],
    { stdio: ['ignore', out, 'inherit'] },
  );
} finally {
  closeSync(out);
}
const input = openSync(part, 'r');
try {
  execFileSync('docker', [...compose, 'pg_restore', '--list'], {
    stdio: [input, 'ignore', 'inherit'],
  });
} finally {
  closeSync(input);
}
renameSync(part, name);
console.log(name);
