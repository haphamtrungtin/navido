'use client';
import { usePathname } from '@/i18n/navigation';
import { LocaleLink } from '@/components/navigation/locale-link';
import { LanguageSwitcher } from '@/components/navigation/language-switcher';
import {
  navigationItems,
  type NavigationCopy,
  siteName,
} from '@/lib/site-config';
import type { Locale } from '@/i18n/types';

import { Container } from './container';
import { MobileNavigation } from './mobile-navigation';

type HeaderProps = Readonly<{
  callHref: string;
  copy: NavigationCopy;
  locale: Locale;
  mapsHref: string;
}>;

export function Header({ callHref, copy, locale, mapsHref }: HeaderProps) {
  const path = usePathname().replace(/^\/(vi|en|ko)(?=\/|$)/, '') || '/';
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--navido-rule)] bg-[color:rgb(252_249_241_/_96%)] backdrop-blur-sm">
      <Container className="flex min-h-20 items-center justify-between gap-6">
        <LocaleLink
          className="text-lg font-semibold tracking-[0.14em] text-[var(--navido-ink)]"
          href="/"
          locale={locale}
        >
          {siteName}
        </LocaleLink>

        <div className="hidden items-center gap-10 lg:flex">
          <nav aria-label={copy.primary} className="flex items-center gap-6">
            {navigationItems.map((item) => (
              <LocaleLink
                aria-current={path === item.href ? 'page' : undefined}
                className="aria-[current=page]:font-semibold aria-[current=page]:border-botanical aria-[current=page]:text-botanical border-b border-transparent py-1 text-sm text-[var(--navido-muted-ink)] hover:border-current hover:text-[var(--navido-ink)]"
                href={item.href}
                key={item.key}
                locale={locale}
              >
                {copy[item.key]}
              </LocaleLink>
            ))}
          </nav>
          <LanguageSwitcher label={copy.language} locale={locale} />
          <a
            className="rounded-full bg-botanical px-5 py-3 text-sm text-white hover:border-[var(--navido-ink)]"
            href={mapsHref}
            rel="noreferrer"
            target={mapsHref.startsWith('/') ? undefined : '_blank'}
          >
            {copy.directions}
          </a>
        </div>

        <MobileNavigation
          callHref={callHref}
          copy={copy}
          locale={locale}
          mapsHref={mapsHref}
        />
      </Container>
    </header>
  );
}
