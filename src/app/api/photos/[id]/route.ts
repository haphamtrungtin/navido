import { orderingEnabled } from '@/lib/ordering-mode';
import postgres from 'postgres';
import { z } from 'zod';
let pool: ReturnType<typeof postgres> | undefined;
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (
    !orderingEnabled() ||
    process.env.MENU_BACKEND !== 'postgres' ||
    !z.string().uuid().safeParse(id).success
  )
    return new Response(null, { status: 404 });
  const sql = (pool ??= postgres({ max: 2, idle_timeout: 15 }));
  const [row] = await sql`select image from navido.photos where id=${id}`;
  return row
    ? new Response(new Uint8Array(row.image), {
        headers: {
          'Content-Type': 'image/webp',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=86400',
        },
      })
    : new Response(null, { status: 404 });
}
