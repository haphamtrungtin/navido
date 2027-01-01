import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { StoreList } from '@/sections/visit/store-list';
import { isOpenAt } from '@/sections/visit/store-hours';

it('shows only the two confirmed locations with distinct contacts', () => {
  render(<StoreList locale="vi" />);
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(screen.queryByText(/Scenic Valley/i)).toBeNull();
  for (const [name, phone, map] of [
    ['Hưng Phước 2', '+84765657635', 'Hưng Phước 2'],
    ['Nam Quang 1', '+84368979361', 'Nam Quang 1'],
  ] as const) {
    const card = within(screen.getByText(name).closest('article')!);
    expect(card.getByRole('link', { name: /^0/ })).toHaveAttribute(
      'href',
      'tel:' + phone,
    );
    expect(
      decodeURIComponent(
        card.getByRole('link', { name: /Chỉ đường/ }).getAttribute('href')!,
      ),
    ).toContain(map);
  }
  expect(screen.getByText(/Gọi xác nhận/)).toHaveAttribute(
    'href',
    'tel:+84765657635',
  );
});
it('opens at 07:00 and closes at 22:00 in Vietnam', () => {
  for (const [utc, open] of [
    ['00:00', true],
    ['14:59', true],
    ['15:00', false],
    ['23:59', false],
  ] as const)
    expect(
      isOpenAt(new Date('2026-12-28T' + utc + ':00Z'), '07:00–22:00'),
    ).toBe(open);
});
