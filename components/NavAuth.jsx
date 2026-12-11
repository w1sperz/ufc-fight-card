'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function NavAuth() {
  const { user, isPro, isAdmin } = useAuth();
  return (
    <div className="ml-auto flex items-center gap-4 text-sm">
      {isAdmin && <Link href="/admin" className="font-semibold">Админка</Link>}
      <Link href="/pro" className={isPro ? 'font-semibold text-live' : 'text-steel hover:text-ink'}>{isPro ? 'Pro ✓' : 'Pro'}</Link>
      {user ? (
        <button onClick={() => supabase.auth.signOut()} className="text-steel hover:text-ink">Выйти</button>
      ) : (
        <Link href="/login" className="font-semibold">Войти</Link>
      )}
    </div>
  );
}
