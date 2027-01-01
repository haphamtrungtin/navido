'use client';
import { copy } from '../../ordering/copy';
import { createContext, useRef, useContext, useState } from 'react';
import { choiceKey, quote, type Entry } from '../domain/cart';
import { formatPriceVnd } from '../domain/normalize';
import type { DisplayMenuItem } from '../domain/types';
import type { Locale } from '@/i18n/types';

export const Actions = createContext<{
  add: (entry: Entry) => void;
  open: (id: string, trigger?: HTMLElement) => void;
} | null>(null);
const labels = {
  vi: ['Thêm vào giỏ', 'Bắt buộc', 'Tùy chọn', 'Tạm hết'],
  en: ['Add to Cart', 'Required', 'Optional', 'Sold out'],
  ko: ['장바구니 담기', '필수', '선택', '품절'],
} as const;
export function AddItem({
  item,
  locale,
  expanded = false,
  close,
  initial,
}: {
  item: DisplayMenuItem;
  locale: Locale;
  expanded?: boolean;
  initial?: Entry;
  close?: () => void;
}) {
  const actions = useContext(Actions);
  const [picks, set] = useState<string[]>(
    () =>
      initial?.picks.filter((k) =>
        item.optionGroups?.some(
          (g) =>
            g.active &&
            g.choices.some((c) => c.active && choiceKey(g.id, c.id) === k),
        ),
      ) ?? [],
  );
  const [quantity, number] = useState(initial?.quantity ?? 1);
  const [note, setNote] = useState(initial?.note ?? '');
  const last = useRef(0);
  const t = copy[locale];
  const { valid, price } = quote(item, picks);
  const groups = item.optionGroups?.filter((g) => g.active) ?? [];
  const configure = !expanded && groups.length > 0;
  const [add, required, optional, sold] = labels[locale];
  if (!actions) return null;
  return (
    <>
      {expanded &&
        groups.map((g) => {
          const choices = g.choices;
          const keys = choices.map((c) => choiceKey(g.id, c.id));
          const count = keys.filter((k) => picks.includes(k)).length;
          const single = g.maxSelections === 1 && g.minSelections === 1;
          return (
            <fieldset
              key={g.id}
              className="mt-4 border-t border-botanical/20 text-sm"
            >
              <legend className="pr-3 font-semibold">
                {g.name[locale]} · {g.minSelections ? required : optional}{' '}
                {count}/{g.maxSelections}
              </legend>
              {choices.map((c) => {
                const k = choiceKey(g.id, c.id);
                const checked = picks.includes(k);
                return (
                  <label
                    key={k}
                    className="flex min-h-11 cursor-pointer items-center gap-3"
                  >
                    <input
                      className="size-5 accent-botanical"
                      type={single ? 'radio' : 'checkbox'}
                      name={g.id}
                      checked={checked}
                      disabled={
                        !c.active ||
                        (!single && !checked && count >= g.maxSelections)
                      }
                      onChange={() =>
                        set(
                          single
                            ? [...picks.filter((p) => !keys.includes(p)), k]
                            : checked
                              ? picks.filter((p) => p !== k)
                              : [...picks, k],
                        )
                      }
                    />
                    <span className="flex-1">
                      {c.name[locale]} {!c.active && sold}
                    </span>
                    <span>
                      {single
                        ? formatPriceVnd(item.priceVnd + c.priceVnd, locale)
                        : c.priceVnd
                          ? '+' + formatPriceVnd(c.priceVnd, locale)
                          : ''}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          );
        })}
      {expanded && (
        <label className="mt-4 block text-sm">
          {t.note}
          <input
            maxLength={200}
            className="mt-1 w-full rounded-xl border border-botanical/30 bg-white p-3 text-base"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      )}
      <div
        className={
          expanded
            ? 'sticky bottom-0 z-10 -mx-5 mt-3 flex items-center gap-2 border-t border-botanical/15 bg-paper px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]'
            : 'mt-3'
        }
      >
        {expanded && (
          <div className="flex items-center rounded-full border border-botanical/30">
            <button
              className="size-11 disabled:opacity-30"
              aria-label={t.qty + ' −'}
              disabled={quantity === 1}
              onClick={() => number(quantity - 1)}
            >
              −
            </button>
            {quantity}
            <button
              className="size-11 disabled:opacity-30"
              aria-label={t.qty + ' +'}
              disabled={quantity >= 99}
              onClick={() => number(quantity + 1)}
            >
              +
            </button>
          </div>
        )}
        <button
          type="button"
          data-add-item
          aria-haspopup={configure ? 'dialog' : undefined}
          disabled={item.isAvailable === false || (!configure && !valid)}
          className="min-h-11 w-full cursor-pointer rounded-full bg-botanical px-2 py-2 text-sm font-medium text-white hover:bg-espresso disabled:cursor-not-allowed disabled:opacity-50"
          onClick={(event) => {
            if (configure) return actions.open(item.id, event.currentTarget);
            const now = Date.now();
            if (now - last.current < 450) return;
            last.current = now;
            actions.add({
              id: item.id,
              picks,
              quantity,
              ...(note.trim() ? { note: note.trim() } : {}),
            });
            close?.();
          }}
        >
          {item.isAvailable === false
            ? sold
            : initial
              ? t.save
              : configure
                ? groups[0]?.name.en === 'Size'
                  ? { vi: 'Chọn size', en: 'Choose size', ko: '사이즈 선택' }[
                      locale
                    ]
                  : { vi: 'Tùy chọn', en: 'Choose options', ko: '옵션 선택' }[
                      locale
                    ]
                : add}
          <span className="sr-only"> · {item.name[locale]}</span>
          {expanded && (
            <span aria-live="polite">
              {' '}
              · {formatPriceVnd(price * quantity, locale)}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
