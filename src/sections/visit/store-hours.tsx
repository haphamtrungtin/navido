'use client';
import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/types';
export function isOpenAt(date: Date, hours: string) {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  const [start, end] = hours.split('–');
  return !!start && !!end && time >= start && time < end;
}
export function StoreHours({
  locale,
  hours,
}: {
  locale: Locale;
  hours: string;
}) {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    const update = () => setOpen(isOpenAt(new Date(), hours));
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [hours]);
  if (open === null) return null;
  return (
    <span className="ml-2 font-semibold text-botanical">
      {open
        ? { vi: 'Đang mở cửa', en: 'Open now', ko: '영업 중' }[locale]
        : { vi: 'Đã đóng cửa', en: 'Closed', ko: '영업 종료' }[locale]}
    </span>
  );
}
