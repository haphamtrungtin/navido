import type postgres from 'postgres';
import { nextStages, type Stage } from './domain';
export async function transition(
  db: postgres.Sql,
  branch: string,
  a: { reference: string; status: Stage; version: number; reason: string },
  actor?: string,
) {
  if (a.status === 'rejected' && !a.reason) return 422;
  return await db.begin(async (sql) => {
    const [old] =
      await sql`select status,version from trial.orders where store=${branch} and reference=${a.reference} for update`;
    if (!old) return 404;
    if (
      old.version !== a.version ||
      !nextStages[old.status as Stage].includes(a.status)
    )
      return 409;
    await sql`update trial.orders set status=${a.status},version=version+1,reason=${a.status === 'rejected' ? a.reason : null} where reference=${a.reference} and store=${branch}`;
    await sql`insert into trial.events(reference,version,status,store) values(${a.reference},${a.version + 1},${a.status},${branch})`;
    if (actor)
      await sql`insert into ops.audit(actor,action,target) values(${actor},${a.status},${a.reference})`;
    return 200;
  });
}
