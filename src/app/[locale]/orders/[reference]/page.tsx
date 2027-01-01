import { orderingEnabled } from '@/lib/ordering-mode';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/types';
import { Confirmation } from '@/features/ordering/confirmation';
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
      { vi: 'Theo dõi đơn', en: 'Order status', ko: '주문 상태' }[locale] +
      ' · NAVIDO',
    robots: { index: false, follow: false },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; reference?: string }>;
}) {
  const { locale, reference } = await params;
  if (
    !orderingEnabled() ||
    process.env.MENU_BACKEND !== 'postgres' ||
    !isLocale(locale)
  )
    notFound();
  return <Confirmation locale={locale} reference={reference!} />;
}
