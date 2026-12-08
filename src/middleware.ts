import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const MIDDLEWARE_AUTH_CACHE_TTL_MS = 45 * 1000;
const middlewareAuthCache = new Map<string, { authenticated: boolean; expiresAtMs: number }>();

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers
    }
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If Supabase credentials are not configured, allow local development without blocking
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return response;
  }

  const pathname = request.nextUrl.pathname;
  const protectedPrefixes = ['/dashboard', '/onboarding', '/agency', '/office'];
  const isProtectedPath = protectedPrefixes.some((prefix) => pathname.startsWith(prefix));
  const authPaths = ['/auth', '/login', '/register'];
  const isAuthPath = authPaths.includes(pathname);
  const sbCookies = request.cookies
    .getAll()
    .filter((cookie) => cookie.name.startsWith('sb-'));
  const hasSupabaseCookie = sbCookies.length > 0;

  // Skip expensive remote Supabase getUser() round-trips on public pages or cookie-less auth pages
  if (!isProtectedPath && !(isAuthPath && hasSupabaseCookie)) {
    return response;
  }

  // Fast 0ms short-circuit when the exact auth cookie fingerprint was verified within the last 45s
  const cookieKey = sbCookies.map((c) => `${c.name}=${c.value}`).sort().join(';');
  const now = Date.now();
  const cached = cookieKey ? middlewareAuthCache.get(cookieKey) : undefined;
  let user: { id: string } | null = null;

  if (cached && cached.expiresAtMs > now) {
    user = cached.authenticated ? { id: 'cached' } : null;
  } else {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options
          });
          response = NextResponse.next({
            request: {
              headers: request.headers
            }
          });
          response.cookies.set({
            name,
            value,
            ...options
          });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options
          });
          response = NextResponse.next({
            request: {
              headers: request.headers
            }
          });
          response.cookies.set({
            name,
            value: '',
            ...options
          });
        }
      }
    });

    const { data } = await supabase.auth.getUser();
    user = data.user;

    if (cookieKey) {
      if (middlewareAuthCache.size > 300) middlewareAuthCache.clear();
      middlewareAuthCache.set(cookieKey, {
        authenticated: Boolean(user),
        expiresAtMs: now + MIDDLEWARE_AUTH_CACHE_TTL_MS
      });
    }
  }

  if (isProtectedPath && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/auth';
    redirectUrl.searchParams.set('mode', 'login');
    redirectUrl.searchParams.set('redirectedFrom', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect already-authenticated users away from auth pages directly into the office
  if (isAuthPath && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/office';
    redirectUrl.search = '';
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match page routes only; skip static files, images, and API routes (API handlers verify auth directly).
     */
    '/((?!_next/static|_next/image|favicon.ico|api/).*)'
  ]
};

