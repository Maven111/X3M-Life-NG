import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

interface CachedAuthUser {
  user: User;
  expiresAtMs: number;
}

const VERIFIED_USER_CACHE_TTL_MS = 60 * 1000;
const verifiedUserCache = new Map<string, CachedAuthUser>();

function pruneUserCache(now: number) {
  if (verifiedUserCache.size <= 400) return;
  verifiedUserCache.forEach((v, k) => {
    if (v.expiresAtMs <= now) verifiedUserCache.delete(k);
  });
}

export function invalidateServerUserCache(accessToken?: string) {
  if (accessToken) {
    verifiedUserCache.delete(accessToken);
  } else {
    verifiedUserCache.clear();
  }
}

/**
 * Server-side Supabase client for Next.js App Router (Server Components, Route Handlers, Actions).
 * Safely reads and updates user auth session tokens stored in secure HTTP-only cookies.
 */
export function createServerSupabaseClient() {
  const cookieStore = cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          // The `set` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: '', ...options });
        } catch {
          // The `delete` method was called from a Server Component.
        }
      }
    }
  });
}

/**
 * Fast verified Supabase Auth user lookup for Server Components & Route Handlers:
 * - Short-circuits in 0ms when no `sb-*` auth cookie is present.
 * - Reads local session cookie (`getSession`) and caches verified `getUser(token)`
 *   results for up to 60s (bounded by JWT `expires_at`) so rapid route transitions
 *   avoid redundant ~1s remote HTTP calls to Supabase Auth.
 */
export async function getVerifiedServerUser(): Promise<User | null> {
  const cookieStore = cookies();
  const hasSupabaseCookie = cookieStore.getAll().some((c) => c.name.startsWith('sb-'));
  if (!hasSupabaseCookie) {
    return null;
  }

  const supabase = createServerSupabaseClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    return null;
  }

  const now = Date.now();
  const cached = verifiedUserCache.get(session.access_token);
  if (cached && cached.expiresAtMs > now) {
    return cached.user;
  }

  const {
    data: { user },
    error
  } = await supabase.auth.getUser(session.access_token);

  if (error || !user) {
    verifiedUserCache.delete(session.access_token);
    return null;
  }

  const jwtExpiryMs = session.expires_at ? session.expires_at * 1000 : now + VERIFIED_USER_CACHE_TTL_MS;
  const cacheUntil = Math.min(jwtExpiryMs - 2000, now + VERIFIED_USER_CACHE_TTL_MS);
  if (cacheUntil > now) {
    pruneUserCache(now);
    verifiedUserCache.set(session.access_token, { user, expiresAtMs: cacheUntil });
  }

  return user;
}
