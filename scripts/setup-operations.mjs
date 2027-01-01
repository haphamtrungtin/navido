import { randomBytes } from 'node:crypto';
import { readFileSync, appendFileSync } from 'node:fs';
const current = readFileSync('.env.compose', 'utf8');
for (const key of ['NAVIDO_OPS_PASSWORD', 'NAVIDO_OWNER_KEY']) {
  if (!current.split(/\r?\n/).some((line) => line.startsWith(key + '=')))
    appendFileSync(
      '.env.compose',
      '\n' + key + '=' + randomBytes(24).toString('hex') + '\n',
    );
}
