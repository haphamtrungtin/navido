import { orderingEnabled } from '@/lib/ordering-mode';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Container } from '@/components/layout/container';
import { MenuBrowser } from '@/features/menu/components/menu-browser';
import { getPublishedMenu } from '@/features/menu/repository/published-menu-repository';
import { MenuReadStatus } from '@/features/menu/components/menu-read-status';
import { isLocale } from '@/i18n/types';
import { businessProfile } from '@/lib/business-profile';
import { buildPageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};

  const metadata = await getTranslations({ locale, namespace: 'Metadata' });
  return buildPageMetadata({
    description: metadata('menu.description'),
    locale,
    page: 'menu',
    siteUrl: businessProfile.siteUrl,
    title: metadata('menu.title'),
  });
}

export default async function MenuPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const menu = await getTranslations({ locale, namespace: 'Menu' });
  const snapshot = await getPublishedMenu().catch(() => null);
  if (!snapshot)
    return (
      <main>
        <MenuReadStatus locale={locale} unavailable />
      </main>
    );
  const { categories, items: allItems } = snapshot;
  if (categories.length === 0)
    return (
      <main>
        <MenuReadStatus locale={locale} />
      </main>
    );
  return (
    <main>
      <Container className="py-4 md:py-7" data-menu-introduction>
        <section className="grid items-end gap-2 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-7">
            <span className="mb-2 hidden md:block text-xs uppercase text-[var(--navido-muted-ink)]">
              {menu('eyebrow')}
            </span>
            <h1 className="text-3xl font-light leading-none md:text-5xl">
              {menu('title')}
            </h1>
          </div>
          <p className="max-w-md text-base leading-7 text-[var(--navido-muted-ink)] md:col-span-5 md:text-lg md:leading-8">
            <span className="hidden md:inline">{menu('introduction')}</span>
            {process.env.MENU_BACKEND === 'postgres' && (
              <span className="md:mt-2 block text-sm leading-5">
                {!snapshot.offer
                  ? {
                      vi: 'Giá đã bao gồm VAT.',
                      en: 'Prices include VAT.',
                      ko: '부가세 포함 가격입니다.',
                    }[locale]
                  : locale === 'vi'
                    ? 'Giá đã bao gồm VAT. Gọi một món brunch, giảm 20% cho một thức uống.'
                    : locale === 'ko'
                      ? '부가세 포함 가격입니다. 브런치 메뉴 주문 시 음료 20% 할인 (1메뉴 1음료).'
                      : 'Prices include VAT. Enjoy 20% off one drink per brunch dish.'}
              </span>
            )}
          </p>
        </section>
      </Container>
      <MenuBrowser
        offer={snapshot.offer}
        trial={orderingEnabled() && process.env.MENU_BACKEND === 'postgres'}
        categories={categories}
        items={allItems}
        locale={locale}
        label={menu('categoryNavigation')}
      />
    </main>
  );
}
