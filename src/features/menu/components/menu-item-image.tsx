'use client';
import Image from 'next/image';
import { useState } from 'react';
import framing from './glass-framing.json';

type Props = {
  locale?: 'vi' | 'en' | 'ko';
  src?: string;
  alt: string;
  expanded?: boolean;
};
export function MenuItemImage(props: Props) {
  return <Photo key={props.src} {...props} />;
}

// Source percentages: rim, base, optional horizontal centre. Keep the original
// proportions and reserve room above the rim for foam and garnishes.
const silhouettes: Record<string, string> = {
  '/images/navido/menu/print-seasonal-strawberry-lemon-tea.webp':
    'polygon(9% 13%,12% 10%,20% 8%,31% 6%,44% 5%,57% 5%,63% 0,99% 0,91% 8%,97% 10%,99% 13%,96% 20%,83% 82%,80% 85%,73% 88%,61% 89%,43% 89%,33% 88%,26% 85%,23% 80%)',
  '/images/navido/menu/print-seasonal-passion-pineapple-tea.webp':
    'polygon(5% 21%,7% 18%,14% 16%,25% 14%,33% 13%,47% 13%,55% 12%,71% 11%,83% 13%,91% 17%,97% 21%,84% 90%,80% 93%,72% 95%,61% 96%,42% 96%,31% 95%,23% 92%,21% 89%)',
  '/images/navido/menu/print-seasonal-mango-jasmine-milk-tea.webp':
    'polygon(3% 12%,7% 9%,14% 7%,21% 6%,26% 2%,31% 3%,41% 0,48% 3%,56% 2%,66% 3%,72% 3%,76% 6%,85% 7%,92% 10%,95% 13%,79% 87%,76% 90%,65% 92%,54% 93%,36% 93%,22% 91%,13% 88%,11% 85%)',
  '/images/navido/menu/print-seasonal-apricot-ginger-tea.webp':
    'polygon(2% 20%,4% 17%,10% 14%,22% 12%,34% 10%,49% 10%,55% 7%,63% 5%,71% 6%,77% 8%,81% 12%,81% 16%,87% 18%,91% 21%,71% 88%,68% 91%,61% 94%,49% 95%,32% 95%,19% 94%,10% 91%,8% 87%)',
};
function frame(src: string) {
  const bounds: Record<string, number[]> = framing;
  const points = bounds[src];
  if (!points) return;
  const [rim = 0, base = 100, x = 50] = points;
  const scale = Math.min(61 / (base - rim), 87 / base);
  return {
    height: scale * 100 + '%',
    top: 87 - base * scale + '%',
    left: '50%',
    transform: 'translateX(-' + x + '%)',
  };
}
function Photo({ src, alt, expanded, locale = 'en' }: Props) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );
  const position = src ? frame(src) : undefined;
  return (
    <div
      className={
        'relative isolate grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-lg bg-[#f2eadd] ' +
        (expanded ? 'mx-auto max-w-[33dvh]' : '')
      }
    >
      {!src || status === 'failed' ? (
        <span className="grid place-items-center gap-2 text-espresso">
          <span aria-hidden="true" className="text-sm tracking-[0.18em]">
            NAVIDO
          </span>
          <span className="text-xs" lang={locale}>
            {{ vi: 'Chưa có ảnh', en: 'No Image', ko: '사진 준비 중' }[locale]}
          </span>
        </span>
      ) : (
        <>
          {expanded && status === 'ready' && (
            <div
              aria-hidden="true"
              className="absolute -inset-6 bg-cover bg-center blur-2xl opacity-20"
              style={{ backgroundImage: 'url(' + JSON.stringify(src) + ')' }}
            />
          )}
          {src && silhouettes[src] && (
            <div
              aria-hidden="true"
              className="absolute bottom-[10%] left-[36%] h-[4%] w-[28%] rounded-[100%] bg-espresso/25 blur-[4px]"
            />
          )}
          <Image
            src={src}
            alt={alt}
            width={480}
            height={360}
            unoptimized
            onLoad={expanded ? () => setStatus('ready') : undefined}
            onError={() => setStatus('failed')}
            style={
              position
                ? { ...position, clipPath: silhouettes[src] ?? undefined }
                : undefined
            }
            className={
              position
                ? silhouettes[src]
                  ? 'absolute w-auto max-w-none'
                  : 'absolute w-auto max-w-none drop-shadow-md [mask-image:radial-gradient(ellipse_closest-side,black_66%,transparent_100%)]'
                : 'absolute inset-0 h-full w-full object-contain'
            }
          />
        </>
      )}
    </div>
  );
}
