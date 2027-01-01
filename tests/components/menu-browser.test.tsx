import { afterEach, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MenuBrowser } from '@/features/menu/components/menu-browser';
import { parsePublishedMenu } from '@/features/menu/domain/published-menu';
import data from '@/features/menu/data/print-menu.json';
const menu = parsePublishedMenu(data);
afterEach(() => {
  cleanup();
  localStorage.clear();
  history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});
it('combines accent-insensitive multilingual search and filters, and clears empty results', () => {
  render(<MenuBrowser {...menu} locale="vi" label="Danh mục" />);
  Object.assign(HTMLElement.prototype, { scrollIntoView: vi.fn() });
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'ca phe sua da' } });
  expect(screen.getByText('Cà Phê Sữa Đá')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Đồ ăn' }));
  expect(screen.getByText('Không tìm thấy món phù hợp.')).toBeVisible();
  fireEvent.click(screen.getByText('Xóa bộ lọc'));
  expect(document.querySelectorAll('[data-menu-item]')).toHaveLength(117);
  fireEvent.change(search, { target: { value: '아보카도 커피' } });
  expect(screen.getByText('Avocado Coffee')).toBeVisible();
  expect(document.querySelectorAll('[data-menu-category]')).toHaveLength(1);
});
it('opens a shareable link with both prices and closes without leaving the page', async () => {
  const item = menu.items.find((i) => i.name.en === 'Carrot Cake')!;
  history.replaceState({}, '', '#item-' + item.id);
  const show = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  Object.assign(HTMLDialogElement.prototype, {
    showModal: show,
    close: vi.fn(),
  });
  render(<MenuBrowser {...menu} items={[item]} locale="en" label="Menu" />);
  const panel = await screen.findByRole('dialog');
  expect(show).toHaveBeenCalled();
  expect(panel).toHaveTextContent('750,000');
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(location.hash).toBe('');
  expect(document.body.style.overflow).toBe('');
});

function dialogs() {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
}
it('keeps all missing images explicit, merges quantities, persists across locales and removes items', () => {
  dialogs();
  const items = menu.items.filter((i) => !i.imagePath);
  const view = render(
    <MenuBrowser {...menu} items={items} locale="en" label="Menu" />,
  );
  expect(screen.getAllByText('No Image')).toHaveLength(9);
  const add = screen.getAllByRole('button', { name: /Add to Cart/ })[0]!;
  fireEvent.click(add);
  fireEvent.click(add);
  expect(screen.getByRole('button', { name: 'Cart (1)' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cart (1)' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByText('+'));
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.getByRole('button', { name: 'Cart (2)' })).toBeVisible();
  view.unmount();
  render(<MenuBrowser {...menu} items={items} locale="ko" label="Menu" />);
  fireEvent.click(screen.getByRole('button', { name: '장바구니 (2)' }));
  const cart = within(screen.getByRole('dialog'));
  expect(cart.getByText('사진 준비 중')).toBeVisible();
  expect(cart.getAllByRole('listitem')).toHaveLength(1);
  fireEvent.click(cart.getByText('+'));
  expect(cart.getByText('3')).toBeVisible();
  fireEvent.click(cart.getByText('−'));
  fireEvent.click(cart.getByText('삭제'));
  expect(cart.getByText('장바구니가 비었습니다')).toBeVisible();
});
it('requires portion selection before adding and totals current menu prices', async () => {
  dialogs();
  const item = menu.items.find((i) => i.name.en === 'Carrot Cake')!;
  render(<MenuBrowser {...menu} items={[item]} locale="en" label="Menu" />);
  fireEvent.click(screen.getByRole('button', { name: /Choose options/ }));
  const detail = within(screen.getByRole('dialog'));
  const add = detail.getByRole('button', { name: /Add to Cart/ });
  expect(add).toBeDisabled();
  fireEvent.click(detail.getAllByRole('radio')[1]!);
  expect(add).toHaveTextContent('750,000');
  fireEvent.click(add);
  await screen.findByRole('button', { name: 'Cart (1)' });
  await new Promise<void>((resolve) => {
    if (!location.hash) resolve();
    else window.addEventListener('hashchange', () => resolve(), { once: true });
  });
  fireEvent.click(screen.getByRole('button', { name: 'Cart (1)' }));
  const cart = within(await screen.findByRole('dialog', { name: 'Cart' }));
  fireEvent.click(cart.getByText('+'));
  expect(cart.getByText('₫1,500,000')).toBeVisible();
});
it('disables sold out items and replaces failed photos', () => {
  const item = {
    ...menu.items[0]!,
    imageUrl: '/photo.webp',
    isAvailable: false,
  };
  render(<MenuBrowser {...menu} items={[item]} locale="en" label="Menu" />);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByText('No Image')).toBeVisible();
  expect(screen.getByRole('button', { name: /Sold out/ })).toBeDisabled();
});
