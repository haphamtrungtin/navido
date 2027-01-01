import { orderingEnabled } from '@/lib/ordering-mode';
import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

import { routing } from './i18n/routing';
import { isLocale } from './i18n/types';
import { updateAdminSession } from './lib/supabase/update-session';

const intlMiddleware = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/api/admin' ||
    path.startsWith('/api/admin/')
  ) {
    if (
      process.env.MENU_BACKEND === 'postgres' &&
      orderingEnabled() &&
      !path.startsWith('/api/')
    )
      return NextResponse.next();
    if (process.env.MENU_BACKEND === 'postgres')
      return new NextResponse(null, { status: 404 });
    return updateAdminSession(request);
  }
  const firstPathSegment = request.nextUrl.pathname.split('/')[1];

  if (firstPathSegment && !isLocale(firstPathSegment)) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
  ],
};
