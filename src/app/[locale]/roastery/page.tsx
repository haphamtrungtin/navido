import { StoreList } from '@/sections/visit/store-list';
import { formatPriceVnd } from '@/features/menu/domain/normalize';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { isLocale, locales } from '@/i18n/types';
import { businessProfile } from '@/lib/business-profile';
import { buildPageMetadata } from '@/lib/metadata';
import { getPublishedMenu } from '@/features/menu/repository/published-menu-repository';
import { MenuReadStatus } from '@/features/menu/components/menu-read-status';
import {
  getRoasteryBeanProducts,
  getRoasteryMedia,
  getRoasteryOrigins,
} from '@/features/roastery/selectors';
import { RoasteryBeans } from '@/sections/roastery/roastery-beans';
import { RoasteryHero } from '@/sections/roastery/roastery-hero';
import { RoasteryOrigins } from '@/sections/roastery/roastery-origins';
import { RoasteryProcess } from '@/sections/roastery/roastery-process';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const metadata = await getTranslations({ locale, namespace: 'Metadata' });

  return buildPageMetadata({
    description: metadata('roastery.description'),
    locale,
    page: 'roastery',
    siteUrl: businessProfile.siteUrl,
    title: metadata('roastery.title'),
  });
}

export default async function RoasteryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const copy = await getTranslations({ locale, namespace: 'Roastery' });
  const snapshot = await getPublishedMenu().catch(() => null);
  const items = snapshot?.items ?? [];
  const handBrew = items.filter(
    (item) =>
      item.categoryId === 'specialty-coffee' &&
      item.optionGroups?.some((g) => g.id === 'method'),
  );
  const beans = getRoasteryBeanProducts(items);

  return (
    <main>
      <RoasteryHero
        copy={{
          action: copy('hero.action'),
          description: copy('hero.description'),
          eyebrow: copy('hero.eyebrow'),
          title: copy('hero.title'),
        }}
        locale={locale}
        media={getRoasteryMedia('roaster-machine')}
      />
      <RoasteryProcess
        copy={{
          eyebrow: copy('process.eyebrow'),
          steps: [
            {
              body: copy('process.stepOneBody'),
              title: copy('process.stepOneTitle'),
            },
            {
              body: copy('process.stepTwoBody'),
              title: copy('process.stepTwoTitle'),
            },
            {
              body: copy('process.stepThreeBody'),
              title: copy('process.stepThreeTitle'),
            },
          ],
          title: copy('process.title'),
        }}
      />
      {!snapshot && <MenuReadStatus locale={locale} unavailable />}
      {handBrew.length ? (
        <section
          className="mx-auto max-w-[1200px] px-5 py-16 md:py-24"
          data-roastery-section="origins"
        >
          <p className="text-sm uppercase tracking-widest text-[var(--navido-botanical)]">
            Hand brew · V60 / Origami
          </p>
          <h2 className="mt-3 mb-10 text-4xl font-light">
            {copy('origins.title')}
          </h2>
          {handBrew.map((item) => (
            <a
              key={item.id}
              className="grid items-baseline gap-3 border-t border-[var(--navido-rule)] py-6 hover:text-[var(--navido-botanical)] md:grid-cols-[1fr_2fr_auto]"
              href={`/${locale}/menu#item-${item.id}`}
            >
              <h3 className="text-xl">{item.name[locale]}</h3>
              <p className="text-sm leading-7">{item.description?.[locale]}</p>
              <span>{formatPriceVnd(item.priceVnd, locale)} ↗</span>
            </a>
          ))}
          <a
            className="mt-5 inline-block border-b py-2"
            href={`/${locale}/menu#specialty-coffee`}
          >
            {copy('beans.action')} →
          </a>
        </section>
      ) : (
        beans.length > 0 && (
          <RoasteryOrigins
            copy={{
              empty: copy('origins.empty'),
              eyebrow: copy('origins.eyebrow'),
              title: copy('origins.title'),
            }}
            origins={getRoasteryOrigins(items)}
          />
        )
      )}
      {beans.length > 0 && (
        <RoasteryBeans
          copy={{
            action: copy('beans.action'),
            empty: copy('beans.empty'),
            title: copy('beans.title'),
          }}
          items={beans}
          locale={locale}
        />
      )}
      <StoreList locale={locale} />
    </main>
  );
}
