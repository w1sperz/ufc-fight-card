'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import FightRow from '@/components/FightRow';
import { FIGHT_SELECT } from '@/lib/format';

export default function Archive() {
  const [fights, setFights] = useState(null);
  useEffect(() => {
    supabase.from('fights').select(FIGHT_SELECT).eq('status', 'completed')
      .then(({ data }) => setFights(data ?? []));
  }, []);

  if (!fights) return <p className="p-8 text-steel">Загружаем архив…</p>;

  const groups = {};
  fights.forEach((f) => (groups[f.event_id] ??= { event: f.event, list: [] }).list.push(f));
  const sorted = Object.values(groups).sort((x, y) => new Date(y.event.date) - new Date(x.event.date));

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <h1 className="py-10 font-display text-4xl sm:text-5xl">Архив боёв</h1>
      {sorted.length === 0 && <p className="text-steel">Завершённых боёв пока нет.</p>}
      {sorted.map(({ event, list }) => (
        <section key={event.title} className="mb-10">
          <h2 className="font-display text-2xl">{event.title}</h2>
          <p className="mb-3 text-sm text-steel">{new Date(event.date).toLocaleDateString('ru-RU', { dateStyle: 'long' })}</p>
          <ul className="divide-y divide-line border border-line">
            {list.map((f) => <FightRow key={f.id} fight={f} />)}
          </ul>
        </section>
      ))}
    </main>
  );
}
