import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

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
  const hasSupabaseCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith('sb-'));

  // Skip expensive remote Supabase getUser() round-trips on public pages or cookie-less auth pages
  if (!isProtectedPath && !(isAuthPath && hasSupabaseCookie)) {
    return response;
  }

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

  const { data: { user } } = await supabase.auth.getUser();

  if (isProtectedPath && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/auth';
    redirectUrl.searchParams.set('mode', 'login');
    redirectUrl.searchParams.set('redirectedFrom', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect already-authenticated users away from auth pages
  if (isAuthPath && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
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

