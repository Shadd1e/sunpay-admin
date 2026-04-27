import { createBrowserClient as _createBrowserClient } from '@supabase/auth-helpers-nextjs';

export const SUPABASE_URL  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Browser client for client components ('use client' only)
export const createBrowserClient = () =>
  _createBrowserClient(SUPABASE_URL, SUPABASE_ANON);
