import { stores } from '@/lib/stores';
import { Container } from '@/components/layout/container';
import type { Locale } from '@/i18n/types';
import { StoreHours } from './store-hours';

const copy = {
  vi: ['Chọn quán', 'Chỉ đường', 'Gọi xác nhận giờ mở cửa', 'Hằng ngày'],
  en: [
    'Choose a location',
    'Directions',
    'Call to confirm opening hours',
    'Daily',
  ],
  ko: ['매장 선택', '길찾기', '영업시간은 전화로 문의해 주세요', '매일'],
} as const;
export function StoreList({ locale }: { locale: Locale }) {
  const [title, directions, confirm, daily] = copy[locale];
  return (
    <section id="stores" className="scroll-mt-20 bg-[#e8ecdf] py-12 md:py-16">
      <Container>
        <h2 className="mb-8 text-3xl font-light md:text-4xl">{title}</h2>
        <div className="grid gap-9 md:grid-cols-2">
          {stores.map((store) => (
            <article
              key={store.id}
              className="flex flex-col items-start gap-3 border-t border-botanical/40 pt-6"
            >
              <h3 className="text-2xl font-medium">{store.name}</h3>
              <address className="not-italic text-muted-ink">
                {store.address}
              </address>
              {store.hours ? (
                <div className="text-sm">
                  {daily} · {store.hours}{' '}
                  <StoreHours locale={locale} hours={store.hours} />
                </div>
              ) : (
                <a
                  className="text-sm underline underline-offset-4"
                  href={store.call}
                >
                  {confirm}
                </a>
              )}
              <div className="mt-auto flex flex-wrap gap-3 pt-3">
                <a
                  href={store.maps}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-botanical px-5 py-3 text-sm font-semibold text-white hover:bg-espresso"
                >
                  {directions} ↗
                </a>
                <a
                  href={store.call}
                  className="rounded-full border border-botanical px-5 py-3 text-sm font-semibold hover:bg-white/60"
                >
                  {store.phone}
                </a>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
