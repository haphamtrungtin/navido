import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const keys = [
  'NAVIDO_DB_PASSWORD',
  'NAVIDO_READER_PASSWORD',
  'NAVIDO_TRIAL_PASSWORD',
  'STAFF_NQ',
  'STAFF_HP',
  'NAVIDO_OPS_PASSWORD',
  'NAVIDO_OWNER_KEY',
];
writeFileSync(
  '.env.trial',
  [
    'NAVIDO_PORT=3101',
    ...keys.map((k) => k + '=' + randomBytes(24).toString('hex')),
    '',
  ].join('\n'),
  { flag: 'wx', mode: 0o600 },
);
