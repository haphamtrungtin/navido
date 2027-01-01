import { orderingEnabled } from '@/lib/ordering-mode';
import { getPublishedMenu } from '@/features/menu/repository/published-menu-repository';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/types';
import { Checkout } from '@/features/ordering/checkout';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return {
    title:
      { vi: 'Nhận tại quán', en: 'Store pickup', ko: '매장 픽업' }[locale] +
      ' · NAVIDO',
    robots: { index: false, follow: false },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; reference?: string }>;
}) {
  const { locale } = await params;
  if (
    !orderingEnabled() ||
    process.env.MENU_BACKEND !== 'postgres' ||
    !isLocale(locale)
  )
    notFound();
  const menu = await getPublishedMenu().catch(() => null);
  return (
    <Checkout offer={menu?.offer} locale={locale} items={menu?.items ?? []} />
  );
}
