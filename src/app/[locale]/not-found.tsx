'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { isLocale } from '@/i18n/types';
export default function LocaleNotFound() {
  const { locale } = useParams<{ locale: string }>();
  const lang = isLocale(locale) ? locale : 'vi';
  const [title, menu, home] = {
    vi: ['Không tìm thấy trang', 'Xem thực đơn', 'Trang chủ'],
    en: ['Page not found', 'View menu', 'Home'],
    ko: ['페이지를 찾을 수 없습니다', '메뉴 보기', '홈'],
  }[lang];
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <p>404</p>
      <h1 className="my-6 text-3xl">{title}</h1>
      <Link
        className="inline-block rounded-full bg-botanical px-6 py-3 text-white"
        href={'/' + lang + '/menu'}
      >
        {menu}
      </Link>
      <Link className="ml-6 inline-block py-3 underline" href={'/' + lang}>
        {home}
      </Link>
    </main>
  );
}
