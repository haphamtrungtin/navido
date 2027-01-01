import { AddItem } from './add-item';
import { formatPriceVnd } from '../domain/normalize';
import type { DisplayMenuItem } from '../domain/types';
import type { Locale } from '@/i18n/types';
import { MenuItemImage } from './menu-item-image';

type Props = { item: DisplayMenuItem; locale: Locale };
export function MenuItemRow({ item, locale }: Props) {
  return (
    <li data-menu-item className="flex min-w-0 flex-col">
      <a
        data-item-link
        href={'#item-' + encodeURIComponent(item.id)}
        aria-haspopup="dialog"
        className="group block flex-1 rounded-lg hover:text-botanical"
      >
        <MenuItemContent item={item} locale={locale} />
      </a>
      <AddItem item={item} locale={locale} />
    </li>
  );
}
export function MenuItemContent({
  item,
  locale,
  expanded = false,
}: Props & { expanded?: boolean }) {
  const name = item.name[locale];
  const description = item.description?.[locale];
  const Title = expanded ? 'h2' : 'h3';
  return (
    <>
      <div className="relative">
        <MenuItemImage
          locale={locale}
          src={item.imageUrl}
          alt={name}
          expanded={expanded}
        />
        {item.categoryId === 'signature' && !expanded && (
          <span className="absolute top-2 left-2 rounded-full bg-paper px-2 py-1 text-[10px] font-semibold text-botanical">
            Signature
          </span>
        )}
      </div>
      <div className={expanded ? 'mt-3' : 'pt-3'}>
        <Title
          data-menu-item-name
          className={
            expanded
              ? 'text-2xl font-medium'
              : 'text-base leading-snug font-medium break-words'
          }
        >
          {name}
        </Title>
        {(!expanded ||
          !item.optionGroups?.some(
            (g) => g.active && g.choices.some((c) => c.priceVnd),
          )) && (
          <p className="my-1 text-sm font-semibold tabular-nums text-botanical">
            {formatPriceVnd(item.priceVnd, locale)}
          </p>
        )}
        {item.isAvailable === false && (
          <small>{{ vi: 'Tạm hết', en: 'Sold out', ko: '품절' }[locale]}</small>
        )}
        {description && (
          <p
            className={
              'text-sm leading-6 text-muted-ink ' +
              (expanded ? '' : 'line-clamp-2')
            }
          >
            {description}
          </p>
        )}
        {!expanded &&
          item.optionGroups?.map((g) => (
            <div key={g.id} className="sr-only">
              <p className="font-semibold">{g.name[locale]}</p>
              {g.choices.map((c) => (
                <p key={c.id} className="flex justify-between gap-4 py-1">
                  <span>{c.name[locale]}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    {g.minSelections === 1 && g.maxSelections === 1
                      ? formatPriceVnd(item.priceVnd + c.priceVnd, locale)
                      : c.priceVnd
                        ? '+' + formatPriceVnd(c.priceVnd, locale)
                        : ''}
                  </span>
                </p>
              ))}
            </div>
          ))}
      </div>
    </>
  );
}
