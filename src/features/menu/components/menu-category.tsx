import type {
  MenuCategory as MenuCategoryType,
  DisplayMenuItem,
} from '@/features/menu/domain/types';
import type { MenuChapter } from '@/features/menu/domain/presentation';
import { getLocalizedValue, type Locale } from '@/i18n/types';

import notes from '../data/print-notes.json';
import { MenuItemRow } from './menu-item-row';

type MenuCategoryProps = Readonly<{
  category: MenuCategoryType;
  chapter: MenuChapter;
  index: number;
  items: readonly DisplayMenuItem[];
  offer?: boolean;
  locale: Locale;
}>;

export function MenuCategory({
  category,
  chapter,
  index,
  items,
  offer = true,
  locale,
}: MenuCategoryProps) {
  const note =
    items.some(
      (item) =>
        item.id.startsWith('print-') ||
        item.id === 'row-52-coffee' ||
        item.id === 'row-7-brunch',
    ) && Object.hasOwn(notes, category.id)
      ? notes[category.id as keyof typeof notes]
      : undefined;
  const list = (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 md:gap-x-6">
      {items.map((item) => (
        <MenuItemRow item={item} key={item.id} locale={locale} />
      ))}
    </ul>
  );

  return (
    <section
      className="scroll-mt-64 lg:scroll-mt-40 border-t border-[var(--navido-rule)] pt-4 md:pt-6"
      data-menu-chapter={chapter}
      data-menu-category={category.id}
      id={category.id}
    >
      <div className="mb-4 flex items-end justify-between gap-6 md:mb-5">
        <div>
          <span className="mb-2 hidden md:block text-[11px] uppercase text-[var(--navido-muted-ink)]">
            {String(index + 1).padStart(2, '0')}
          </span>
          <h2 className="text-2xl font-light leading-tight md:text-3xl">
            {getLocalizedValue(category.name, locale)}
          </h2>
        </div>
        <span className="shrink-0 text-[11px] tabular-nums text-[var(--navido-muted-ink)]">
          {String(items.length).padStart(2, '0')}
        </span>
      </div>

      {note && (offer || category.id !== 'brunch') && (
        <p
          lang={category.id === 'brunch' ? locale : 'en'}
          className="mb-6 max-w-2xl text-sm leading-6 text-[var(--navido-muted-ink)]"
        >
          {category.id === 'brunch'
            ? {
                vi: 'Mỗi món brunch giảm 20% cho một đồ uống.',
                en: note,
                ko: '브런치 한 메뉴당 음료 한 잔 20% 할인',
              }[locale]
            : note}
        </p>
      )}
      {list}
    </section>
  );
}
