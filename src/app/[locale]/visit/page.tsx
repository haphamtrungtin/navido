import { StoreList } from '@/sections/visit/store-list';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { Container } from '@/components/layout/container';
import { EditorialImage } from '@/components/ui/editorial-image';
import { Eyebrow } from '@/components/ui/eyebrow';
import { isLocale, locales } from '@/i18n/types';
import { businessProfile } from '@/lib/business-profile';
import { buildPageMetadata } from '@/lib/metadata';

export const dynamic = 'force-static';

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
    description: metadata('visit.description'),
    locale,
    page: 'visit',
    siteUrl: businessProfile.siteUrl,
    title: metadata('visit.title'),
  });
}

export default async function VisitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const visit = await getTranslations({ locale, namespace: 'Visit' });

  return (
    <main>
      <section className="py-8 md:py-12" data-visit-section="introduction">
        <Container>
          <div className="grid gap-10 md:grid-cols-8 md:items-center md:gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="md:col-span-3 lg:col-span-4 lg:col-start-2">
              <Eyebrow>{visit('eyebrow')}</Eyebrow>
              <h1 className="mt-4 max-w-xl text-4xl font-light leading-tight sm:text-5xl lg:text-6xl">
                {visit('title')}
              </h1>
              <p className="mt-6 max-w-lg text-base leading-8 text-[var(--navido-muted-ink)]">
                {visit('introduction')}
              </p>
              <a
                className="mt-5 inline-block rounded-full bg-botanical px-5 py-3 text-white"
                href="#stores"
              >
                {visit('directions')} ↓
              </a>
            </div>
            <div className="md:col-span-5 lg:col-span-6 lg:col-start-7">
              <EditorialImage
                alt=""
                aspect="16 / 9"
                objectPosition="center"
                priority
                sizes="(min-width: 1024px) 48vw, (min-width: 768px) 60vw, 100vw"
                src="/images/navido/space/navido_space_warm_dining_corner_02.webp"
              />
            </div>
          </div>
        </Container>
      </section>

      <StoreList locale={locale} />
    </main>
  );
}
