import { orderingEnabled } from '@/lib/ordering-mode';
import 'server-only';
import postgres from 'postgres';
import { isMenuImageAsset } from '@/features/catalog/images/assets';
import { parsePublishedMenu } from '../domain/published-menu';

let pool: ReturnType<typeof postgres> | undefined;

export async function readPostgresMenu() {
  const sql = (pool ??= postgres({
    max: 5,
    idle_timeout: 20,
    connect_timeout: 5,
  }));
  const [row] = orderingEnabled()
    ? await sql`select menu,active from navido.public_menu cross join navido.current_offer`
    : await sql`select menu from navido.public_menu`;
  const data = parsePublishedMenu(row?.menu);
  return {
    ...data,
    offer: row?.active !== false,
    items: data.items.map((item) => ({
      ...item,
      imageUrl:
        item.imagePath &&
        (isMenuImageAsset(item.imagePath) ||
          item.imagePath.startsWith('/api/photos/'))
          ? item.imagePath
          : undefined,
    })),
  };
}
