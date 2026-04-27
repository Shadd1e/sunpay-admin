import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return req.cookies.get(name)?.value; },
        set(name: string, value: string, options: Record<string, unknown>) {
          res.cookies.set({ name, value, ...options } as any);
        },
        remove(name: string, options: Record<string, unknown>) {
          res.cookies.set({ name, value: '', ...options } as any);
        },
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession();

  const isLoginPage       = req.nextUrl.pathname === '/login';
  const isUnauthorizedPage = req.nextUrl.pathname === '/unauthorized';

  if (!session) {
    if (isLoginPage || isUnauthorizedPage) return res;
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (isLoginPage) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  if (!isUnauthorizedPage) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, admin_role')
      .eq('id', session.user.id)
      .single();

    if (!profile || profile.role !== 'admin' || !profile.admin_role) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
  }

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
