import { getConfiguredSiteUrl } from './site-url';
export function stagingOrigin() {
  if (process.env.ORDERING_MODE !== 'staging') return null;
  const origin = getConfiguredSiteUrl(process.env.ORDERING_ORIGIN ?? '');
  return origin && origin === getConfiguredSiteUrl() ? origin : null;
}
export function orderingEnabled() {
  return (
    process.env.MENU_BACKEND === 'postgres' &&
    (process.env.ORDERING_MODE === 'test' || !!stagingOrigin())
  );
}
export function acceptsOrderOrigin(headers: Headers) {
  const origin = headers.get('origin');
  if (!origin || !orderingEnabled()) return false;
  const allowed =
    process.env.ORDERING_MODE === 'test'
      ? ['http://127.0.0.1:3100', 'http://localhost:3100'].includes(origin)
      : origin === stagingOrigin();
  return allowed && new URL(origin).host === headers.get('host');
}
