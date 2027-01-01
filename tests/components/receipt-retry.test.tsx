import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Confirmation } from '@/features/ordering/confirmation';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function openReceipt(status: number) {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => new Response(null, { status }));
  vi.stubGlobal('fetch', fetcher);
  render(<Confirmation locale="en" reference="NV-000000000001" />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000);
  });
  return fetcher;
}

it.each([404, 422])('stops receipt polling after HTTP %i', async (status) => {
  const fetcher = await openReceipt(status);
  expect(screen.getByRole('alert')).toHaveTextContent('Order not found');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('bounds temporary failures and allows manual recovery', async () => {
  const fetcher = await openReceipt(503);
  expect(fetcher).toHaveBeenCalledTimes(3);
  await act(async () => screen.getByRole('button', { name: 'Retry' }).click());
  expect(fetcher).toHaveBeenCalledTimes(4);
});
