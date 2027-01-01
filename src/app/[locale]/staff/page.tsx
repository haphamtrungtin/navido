import { orderingEnabled } from '@/lib/ordering-mode';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/types';
import { Staff } from '@/features/ordering/staff';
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
      { vi: 'Quầy nhận đơn', en: 'Order desk', ko: '주문 접수' }[locale] +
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
  return <Staff locale={locale} />;
}
