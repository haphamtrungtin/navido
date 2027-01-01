import { Container } from '@/components/layout/container';
import { EditorialImage } from '@/components/ui/editorial-image';
import { Eyebrow } from '@/components/ui/eyebrow';
import { TextLink } from '@/components/ui/text-link';
import type { DisplayMenuItem } from '@/features/menu/domain/types';
import { getLocalizedValue, type Locale } from '@/i18n/types';

type SignatureHighlightsProps = Readonly<{
  copy: {
    action: string;
    body: string;
    eyebrow: string;

    title: string;
  };
  items: readonly DisplayMenuItem[];
  locale: Locale;
}>;

import { formatPriceVnd } from '@/features/menu/domain/normalize';

export function SignatureHighlights({
  copy,
  items,
  locale,
}: SignatureHighlightsProps) {
  return (
    <section
      className="border-y border-[var(--navido-rule)] bg-[color:rgb(70_56_46_/_4%)] py-[var(--section-gap)]"
      data-home-section="signature-highlights"
    >
      <Container>
        <div className="max-w-2xl">
          <Eyebrow>{copy.eyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-light leading-tight sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-5 text-base leading-8 text-[var(--navido-muted-ink)]">
            {copy.body}
          </p>
        </div>
        <div
          className="mt-12 grid gap-8 md:grid-cols-3"
          data-home-grid="highlights"
        >
          {items.map((item) => (
            <article
              className="border-t border-[var(--navido-rule)] pt-4"
              data-home-highlight
              key={item.id}
            >
              <a
                className="block hover:text-botanical"
                href={
                  '/' + locale + '/menu#item-' + encodeURIComponent(item.id)
                }
              >
                {item.imageUrl && (
                  <EditorialImage
                    alt=""
                    aspect="4 / 3"
                    sizes="(min-width: 768px) 30vw, 100vw"
                    src={item.imageUrl}
                    unoptimized
                    className="object-contain! bg-[#f2eadd]"
                  />
                )}
                <h3 className="mt-5 text-xl font-light leading-snug">
                  {getLocalizedValue(item.name, locale)}
                </h3>
                <p className="mt-2 flex justify-between text-sm font-semibold text-botanical">
                  {formatPriceVnd(item.priceVnd, locale)}{' '}
                  <span aria-hidden="true">↗</span>
                </p>
              </a>
            </article>
          ))}
        </div>
        <TextLink className="mt-10" href="/menu" locale={locale}>
          {copy.action}
        </TextLink>
      </Container>
    </section>
  );
}
