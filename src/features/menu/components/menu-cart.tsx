'use client';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lineKey, type Entry } from '../domain/cart';
import { formatPriceVnd } from '../domain/normalize';
import { basket } from '../../ordering/domain';
import { copy as translations } from '../../ordering/copy';
import { Actions, AddItem } from './add-item';
import type { useCart } from './cart-state';
import type { DisplayMenuItem } from '../domain/types';
import type { Locale } from '@/i18n/types';
import { MenuItemImage } from './menu-item-image';

const copy = {
  vi: [
    'Giỏ hàng',
    'Giỏ hàng đang trống',
    'Xóa',
    'Tạm tính',
    'Đóng',
    'Giảm',
    'Tăng',
    'Giỏ hàng chỉ để chọn món. Đơn chưa được gửi đến quán.',
  ],
  en: [
    'Cart',
    'Your cart is empty',
    'Remove',
    'Subtotal',
    'Close',
    'Decrease',
    'Increase',
    'This is a preview. No order has been sent.',
  ],
  ko: [
    '장바구니',
    '장바구니가 비었습니다',
    '삭제',
    '소계',
    '닫기',
    '수량 감소',
    '수량 증가',
    '미리보기입니다. 주문이 전송되지 않았습니다.',
  ],
} as const;

export function MenuCart({
  items,
  locale,
  lines,
  update,
  add,
  ready,
  warning,
  offer = true,
  trial,
  feedback,
}: ReturnType<typeof useCart> & {
  items: DisplayMenuItem[];
  locale: Locale;
  offer?: boolean;
  trial: boolean;
  feedback: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [saved, announce] = useState(false);
  const [editing, edit] = useState<Entry>();
  const [removed, removeLine] = useState<Entry>();
  const [title, empty, remove, total, close, less, more, note] = copy[locale];
  const t = translations[locale],
    fmt = (n: number) => formatPriceVnd(n, locale);
  const {
    rows,
    subtotal,
    discount,
    total: sum,
    valid,
  } = basket(items, lines, trial && offer);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const button =
    'min-h-11 min-w-11 cursor-pointer rounded-full hover:bg-botanical/10 disabled:opacity-40';
  const selected = items.find((i) => i.id === editing?.id);
  function show() {
    dialog.current?.showModal();
  }
  return (
    <>
      <button
        disabled={!ready}
        type="button"
        aria-haspopup="dialog"
        aria-label={title + ' (' + count + ')'}
        className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-botanical px-3 text-sm text-white hover:bg-espresso"
        onClick={show}
      >
        <svg
          aria-hidden="true"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M2 3h3l3 13h12l2-9H6" />
          <circle cx="10" cy="20" r="1" />
          <circle cx="19" cy="20" r="1" />
        </svg>
        <span className="hidden xl:inline">{title}</span>
        <span
          aria-live="polite"
          className="min-w-5 rounded-full bg-paper px-1 text-espresso"
        >
          {ready ? count : '…'}
        </span>
      </button>
      {ready &&
        createPortal(
          <>
            <div className="fixed inset-x-0 bottom-0 z-[45] pointer-events-none">
              <div
                role="status"
                className="mx-auto w-fit max-w-[95vw] rounded-xl bg-espresso px-4 py-2 text-sm text-white shadow-md empty:hidden lg:mb-6"
              >
                {warning ? t.storage : feedback}
              </div>
              {count > 0 && (
                <div
                  data-cart-bar
                  className="pointer-events-auto border-t border-botanical/20 bg-paper px-4 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] lg:hidden"
                >
                  <button
                    onClick={show}
                    className="flex min-h-12 w-full items-center justify-between rounded-full bg-botanical px-5 text-white"
                  >
                    <span>
                      {t.view} · {count}
                    </span>
                    <b>{valid ? fmt(sum) : '!'}</b>
                  </button>
                </div>
              )}
            </div>
          </>,
          document.body,
        )}
      <dialog
        ref={dialog}
        aria-label={title}
        onCancel={(e) => {
          if (editing) {
            e.preventDefault();
            edit(undefined);
          }
        }}
        onClose={() => {
          edit(undefined);
          announce(false);
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-md overflow-y-auto overscroll-contain bg-paper px-5 text-ink shadow-xl backdrop:bg-black/40"
        onClick={(e) => {
          if (
            e.target === e.currentTarget &&
            e.clientX < e.currentTarget.getBoundingClientRect().left
          )
            dialog.current?.close();
        }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-botanical/20 bg-paper py-3">
          <h2 className="text-xl">
            {editing ? t.edit : title + ' (' + count + ')'}
          </h2>
          <button
            className={button + ' text-2xl'}
            aria-label={close}
            onClick={() =>
              editing ? edit(undefined) : dialog.current?.close()
            }
          >
            ×
          </button>
        </div>
        {editing && selected ? (
          <Actions.Provider
            value={{
              open: () => {},
              add: (line) => {
                add(line, editing);
                announce(true);
                edit(undefined);
                dialog.current?.scrollTo?.(0, 0);
              },
            }}
          >
            <MenuItemImage
              locale={locale}
              src={selected.imageUrl}
              alt={selected.name[locale]}
              expanded
            />
            <h3 className="mt-4 text-xl">{selected.name[locale]}</h3>
            <AddItem
              item={selected}
              locale={locale}
              expanded
              initial={editing}
            />
          </Actions.Provider>
        ) : (
          <>
            {saved && (
              <p className="pt-3 text-sm text-botanical" role="status">
                ✓ {t.changed}
              </p>
            )}
            {warning && <p role="alert">{t.storage}</p>}
            {removed && (
              <button
                className={button + ' underline'}
                onClick={() => {
                  add(removed);
                  removeLine(undefined);
                }}
              >
                {t.undo} ·{' '}
                {items.find((i) => i.id === removed.id)?.name[locale] ??
                  t.missing}
              </button>
            )}
            {!count ? (
              <p className="py-12 text-center">{empty}</p>
            ) : (
              <>
                <ul>
                  {rows.map(
                    ({
                      line,
                      item,
                      choices,
                      price,
                      valid: ok,
                      discount: off,
                    }) => {
                      const name = item?.name[locale] ?? t.missing;
                      return (
                        <li
                          key={lineKey(line)}
                          className="flex gap-3 border-b border-botanical/20 py-5 text-sm"
                        >
                          <div className="w-1/4 shrink-0">
                            <MenuItemImage
                              locale={locale}
                              src={item?.imageUrl}
                              alt={name}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold">{name}</h3>
                            <p>
                              {choices.map((c) => c.name[locale]).join(' · ')}
                            </p>
                            {line.note && (
                              <p className="break-words italic">{line.note}</p>
                            )}
                            {ok ? (
                              <p className="mt-1 tabular-nums">
                                {fmt(price)} × {line.quantity} ={' '}
                                {fmt(price * line.quantity)}
                                {off > 0 && ' (−' + fmt(off) + ')'}
                              </p>
                            ) : (
                              <p role="alert" className="text-red-800">
                                {t.invalid}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap items-center justify-between">
                              <button
                                className={button}
                                disabled={line.quantity <= 1}
                                aria-label={less + ' ' + name}
                                onClick={() => update(line, -1)}
                              >
                                −
                              </button>
                              {line.quantity}
                              <button
                                className={button}
                                disabled={line.quantity >= 99}
                                aria-label={more + ' ' + name}
                                onClick={() => update(line, 1)}
                              >
                                +
                              </button>
                              {item && item.isAvailable !== false && (
                                <button
                                  className={button + ' underline'}
                                  aria-label={t.edit + ' ' + name}
                                  onClick={() => {
                                    announce(false);
                                    edit(line);
                                    dialog.current?.scrollTo?.(0, 0);
                                  }}
                                >
                                  {t.edit}
                                </button>
                              )}
                              <button
                                className={button + ' underline'}
                                aria-label={remove + ' ' + name}
                                onClick={() => {
                                  announce(false);
                                  update(line, -line.quantity);
                                  removeLine(line);
                                }}
                              >
                                {remove}
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    },
                  )}
                </ul>
                <div className="sticky bottom-0 border-t border-botanical/20 bg-paper py-4 text-sm">
                  {discount > 0 && (
                    <>
                      <p className="flex justify-between">
                        {total}
                        <span>{fmt(subtotal)}</span>
                      </p>
                      <p className="flex justify-between text-botanical">
                        {t.promo}
                        <span>−{fmt(discount)}</span>
                      </p>
                    </>
                  )}
                  <p className="my-3 flex justify-between text-lg font-semibold">
                    {discount ? t.total : total}
                    <span>{fmt(sum)}</span>
                  </p>
                  <p className="mb-3 text-sm text-muted-ink">
                    {trial ? t.trial : note}
                  </p>
                  {trial && valid && !warning && (
                    <a
                      className="block rounded-full bg-botanical p-3 text-center text-base font-medium text-white"
                      href={'/' + locale + '/checkout'}
                    >
                      {t.checkout} · {t.pickup}
                    </a>
                  )}
                </div>
              </>
            )}
            <button
              className={button + ' w-full underline mb-5'}
              onClick={() => dialog.current?.close()}
            >
              {t.again}
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
