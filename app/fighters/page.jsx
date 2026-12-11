'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Avatar from '@/components/Avatar';
import { useAuth } from '@/lib/auth';

export default function Fighters() {
  const [list, setList] = useState(null);
  const { favs } = useAuth();
  useEffect(() => {
    supabase.from('fighters').select('*').order('name').then(({ data }) => setList(data ?? []));
  }, []);

  if (!list) return <p className="p-8 text-steel">Загружаем бойцов…</p>;
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-4xl sm:text-5xl">Бойцы</h1>
      <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {list.map((f) => (
          <li key={f.id} className="bg-paper">
            <Link href={`/fighters/${f.id}`} className="flex items-center gap-4 p-4 hover:bg-mat/60">
              <Avatar fighter={f} />
              <div className="min-w-0">
                <div className="font-display text-xl leading-tight">{favs.has(f.id) && <span className="mr-1 text-live">★</span>}{f.name}</div>
                <div className="text-sm text-steel">
                  {f.nickname ? `«${f.nickname}» · ` : ''}{f.weight_class} · {f.wins}–{f.losses}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
