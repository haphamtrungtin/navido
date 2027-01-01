'use client';
import { Actions, AddItem } from './add-item';
import { useCart } from './cart-state';
import { copy as cartText } from '../../ordering/copy';
import { MenuCart } from './menu-cart';
import { useEffect, useState, useMemo, useRef } from 'react';
import type {
  DisplayMenuItem,
  MenuCategory as Category,
} from '../domain/types';
import type { Locale } from '@/i18n/types';
import { CategoryNavigation } from './category-navigation';
import { MenuCategory } from './menu-category';
import { getMenuCategoryPresentation } from '../domain/presentation';
import { MenuItemContent } from './menu-item-row';
import { Container } from '@/components/layout/container';

const labels = {
  vi: {
    search: 'Tìm tên món',
    filters: ['Tất cả', 'Cà phê', 'Đồ uống khác', 'Đồ ăn'],
    clear: 'Xóa bộ lọc',
    empty: 'Không tìm thấy món phù hợp.',
    count: 'món',
    close: 'Đóng',
    link: 'Sao chép liên kết',
    copied: 'Đã sao chép',
  },
  en: {
    search: 'Search the menu',
    filters: ['All', 'Coffee', 'Other drinks', 'Food'],
    clear: 'Reset filters',
    empty: 'No matching items.',
    count: 'items',
    close: 'Close',
    link: 'Copy link',
    copied: 'Link copied',
  },
  ko: {
    search: '메뉴 검색',
    filters: ['전체', '커피', '기타 음료', '음식'],
    clear: '필터 초기화',
    empty: '검색 결과가 없습니다.',
    count: '개',
    close: '닫기',
    link: '링크 복사',
    copied: '복사됨',
  },
};
const coffee = new Set([
  'coffee',
  'brew-coffee',
  'phin',
  'specialty-coffee',
  'concentrate',
  'coffee-beans',
]);
const food = new Set([
  'croffle',
  'cake',
  'brunch',
  'open-toast',
  'soup',
  'salad',
  'pasta',
  'desserts',
]);
function group(item: DisplayMenuItem) {
  if (item.categoryId === 'signature')
    return item.id === 'print-signature-avocado-smoothie' ? 2 : 1;
  return coffee.has(item.categoryId) ? 1 : food.has(item.categoryId) ? 3 : 2;
}
function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
export function MenuBrowser({
  items,
  categories,
  locale,
  label,
  offer = true,
  trial = false,
}: {
  items: DisplayMenuItem[];
  categories: Category[];
  locale: Locale;
  label: string;
  offer?: boolean;
  trial?: boolean;
}) {
  const cart = useCart(items);
  const [feedback, notify] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const opener = useRef<HTMLElement | null>(null);
  function open(id: string, trigger?: HTMLElement) {
    opener.current = trigger ?? null;
    const hash = '#item-' + encodeURIComponent(id);
    history.pushState({ menuDetail: true }, '', hash);
    setHash(hash);
  }
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(0);
  const [hash, setHash] = useState('');
  const [share, setShare] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const copy = labels[locale];
  const selected = items.find(
    (item) => hash === '#item-' + encodeURIComponent(item.id),
  );
  const results = useMemo(() => {
    const normalized = fold(query);
    const words = normalized.split(' ');
    const matched = items.filter((item) => {
      if (filter && group(item) !== filter) return false;
      if (!normalized) return true;
      const names = fold(Object.values(item.name).join(' '));
      return words.every((word) => names.includes(word));
    });
    if (query.trim())
      matched.sort(
        (a, b) =>
          Number(Object.values(b.name).some((n) => fold(n) === normalized)) -
          Number(Object.values(a.name).some((n) => fold(n) === normalized)),
      );
    return categories
      .map((category) => ({
        category,
        items: matched.filter((i) => i.categoryId === category.id),
      }))
      .filter((row) => row.items.length);
  }, [query, filter, items, categories]);
  const visible = useMemo(() => results.map((row) => row.category), [results]);
  useEffect(() => {
    const sync = () => {
      setHash(location.hash);
      setShare('');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal || !selected) return;
    const overflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      modal.close();
      document.body.style.overflow = overflow;
      const target = opener.current;
      if (target)
        requestAnimationFrame(() => {
          if (target.isConnected && !document.querySelector('dialog[open]'))
            target.focus({ preventScroll: true });
        });
    };
  }, [selected]);
  function close() {
    if (history.state?.menuDetail) history.back();
    else {
      history.replaceState(
        history.state,
        '',
        location.pathname + location.search,
      );
      setHash('');
      setShare('');
    }
  }
  const start = useRef<HTMLDivElement>(null);
  function backToResults() {
    if (start.current && start.current.getBoundingClientRect().top < 80)
      start.current.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function reset() {
    backToResults();
    setQuery('');
    setFilter(0);
  }
  return (
    <Actions.Provider
      value={{
        add: (entry) => {
          cart.add(entry);
          notify(
            '✓ ' +
              cartText[locale].added +
              ' · ' +
              items.find((i) => i.id === entry.id)?.name[locale] +
              ' × ' +
              entry.quantity,
          );
          clearTimeout(timer.current);
          timer.current = setTimeout(() => notify(''), 2400);
        },
        open,
      }}
    >
      <div ref={start} className="scroll-mt-20" />
      <div className="sticky top-20 z-20 border-y border-[var(--navido-rule)] bg-paper">
        <Container>
          <div className="flex flex-wrap items-center gap-x-2 py-2 lg:flex-nowrap">
            <div className="flex order-1 h-11 min-w-0 flex-1 items-center gap-3 rounded-lg border border-botanical/40 bg-white/60 px-3 focus-within:border-botanical lg:max-w-sm">
              <svg
                aria-hidden="true"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              <input
                type="search"
                aria-label={copy.search}
                placeholder={copy.search}
                value={query}
                onChange={(e) => {
                  backToResults();
                  setQuery(e.target.value);
                }}
                className="h-full min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none"
              />
            </div>
            <div className="order-3 flex w-full gap-1 lg:order-2 overflow-x-auto pt-1 lg:w-auto lg:pt-0">
              {copy.filters.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={filter === index}
                  onClick={() => {
                    backToResults();
                    setFilter(index);
                  }}
                  className="min-h-11 shrink-0 cursor-pointer rounded-full px-3 text-sm aria-pressed:bg-botanical aria-pressed:text-white aria-pressed:hover:bg-espresso hover:bg-botanical/10"
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="order-2 lg:order-4 lg:ml-auto">
              <MenuCart
                offer={offer}
                trial={trial}
                feedback={feedback}
                {...cart}
                locale={locale}
                items={items}
              />
            </div>
            <span className="order-3 hidden text-sm xl:block" role="status">
              {results.reduce((n, r) => n + r.items.length, 0)} {copy.count}
            </span>
          </div>
          <div className="border-t border-[var(--navido-rule)] lg:hidden">
            <CategoryNavigation
              categories={visible}
              locale={locale}
              label={label}
              variant="mobile"
            />
          </div>
        </Container>
      </div>
      <Container className="grid items-start gap-8 pb-32 pt-2 lg:pt-5 lg:grid-cols-[195px_minmax(0,1fr)]">
        <aside className="sticky top-40 hidden lg:block">
          <CategoryNavigation
            categories={visible}
            locale={locale}
            label={label}
          />
        </aside>
        <div
          className="min-w-0 space-y-12"
          onClick={(e) => {
            const link =
              e.target instanceof Element
                ? e.target.closest<HTMLAnchorElement>('a[data-item-link]')
                : null;
            if (
              !link ||
              e.ctrlKey ||
              e.shiftKey ||
              e.metaKey ||
              e.altKey ||
              e.button !== 0
            )
              return;
            e.preventDefault();
            opener.current = link;
            history.pushState({ menuDetail: true }, '', link.hash);
            setHash(link.hash);
          }}
        >
          {!results.length && (
            <div role="status" className="py-14 text-center">
              <p>{copy.empty}</p>
              <button
                onClick={reset}
                className="mt-4 cursor-pointer rounded-full bg-botanical px-6 py-3 text-white"
              >
                {copy.clear}
              </button>
            </div>
          )}
          {results.map(({ category, items }, index) => (
            <MenuCategory
              offer={offer}
              key={category.id}
              category={category}
              chapter={getMenuCategoryPresentation(category.id).chapter}
              index={index}
              items={items}
              locale={locale}
            />
          ))}
        </div>
      </Container>
      {selected && (
        <dialog
          ref={dialog}
          aria-label={selected.name[locale]}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          className="fixed inset-x-0 top-auto bottom-0 m-auto max-h-[93dvh] overscroll-contain w-full max-w-lg overflow-y-auto rounded-t-3xl bg-paper text-ink shadow-xl backdrop:bg-black/50 sm:inset-y-0 sm:rounded-3xl"
        >
          <div className="px-5 pt-3 pb-1">
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span>
                {
                  categories.find((c) => c.id === selected.categoryId)?.name[
                    locale
                  ]
                }
              </span>
              <button
                type="button"
                className="min-h-11 min-w-11 cursor-pointer rounded-full border border-botanical/40 text-2xl"
                aria-label={copy.close}
                onClick={close}
              >
                ×
              </button>
            </div>
            <MenuItemContent item={selected} locale={locale} expanded />
            <AddItem
              key={selected.id}
              expanded
              item={selected}
              locale={locale}
              close={close}
            />
            <button
              className="min-h-11 cursor-pointer text-sm underline underline-offset-4"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  setShare(copy.copied);
                } catch {
                  setShare(location.href);
                }
              }}
            >
              {copy.link}
            </button>
            <p role="status" className="break-all text-sm">
              {share}
            </p>
          </div>
        </dialog>
      )}
    </Actions.Provider>
  );
}
