import { Noto_Sans, Noto_Sans_KR } from 'next/font/google';

const notoSans = Noto_Sans({
  display: 'swap',
  subsets: ['latin', 'vietnamese'],
  variable: '--font-noto-sans',
  weight: 'variable',
});

const notoSansKr = Noto_Sans_KR({
  preload: false,
  display: 'swap',
  subsets: ['latin', 'vietnamese'],
  variable: '--font-noto-sans-kr',
  weight: 'variable',
});

export const documentFontClassName = `${notoSans.variable} ${notoSansKr.variable}`;
