'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

export default function FavoriteButton({ fighterId }) {
  const { user, favs, toggleFav } = useAuth();
  if (!user) return <Link href="/login" className="text-sm text-steel underline">Войдите, чтобы следить за бойцом</Link>;
  const on = favs.has(fighterId);
  return (
    <button onClick={() => toggleFav(fighterId)} aria-pressed={on}
      className={`border px-3 py-1.5 text-sm ${on ? 'border-ink bg-ink text-paper' : 'border-line bg-paper'}`}>
      {on ? '★ Вы следите' : '☆ Следить за бойцом'}
    </button>
  );
}
