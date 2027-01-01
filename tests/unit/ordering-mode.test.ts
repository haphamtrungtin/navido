import { afterEach, expect, it, vi } from 'vitest';
import { acceptsOrderOrigin, orderingEnabled } from '@/lib/ordering-mode';

afterEach(() => vi.unstubAllEnvs());

function allowed(origin: string, host = new URL(origin).host) {
  return acceptsOrderOrigin(new Headers({ origin, host }));
}

it('keeps the read-only menu and the local trial separate', () => {
  vi.stubEnv('MENU_BACKEND', 'postgres');
  vi.stubEnv('ORDERING_MODE', '');
  expect(orderingEnabled()).toBe(false);
  vi.stubEnv('ORDERING_MODE', 'test');
  expect(allowed('http://127.0.0.1:3100')).toBe(true);
  expect(allowed('http://127.0.0.1:3101')).toBe(false);
  expect(allowed('http://localhost:3100')).toBe(true);
  vi.stubEnv('MENU_BACKEND', 'supabase');
  expect(orderingEnabled()).toBe(false);
});

it('requires matching HTTPS site and staging origins', () => {
  vi.stubEnv('MENU_BACKEND', 'postgres');
  vi.stubEnv('ORDERING_MODE', 'staging');
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://navido.example');
  for (const origin of ['', 'http://navido.example', 'https://other.example']) {
    vi.stubEnv('ORDERING_ORIGIN', origin);
    expect(orderingEnabled()).toBe(false);
  }
  vi.stubEnv('ORDERING_ORIGIN', 'https://navido.example');
  expect(allowed('https://navido.example')).toBe(true);
  expect(allowed('https://navido.example', 'other.example')).toBe(false);
  expect(acceptsOrderOrigin(new Headers())).toBe(false);
});
