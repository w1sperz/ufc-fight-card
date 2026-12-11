'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function Predictions({ fight }) {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('predictions').select('user_id, fighter_id').eq('fight_id', fight.id);
    setRows(data ?? []);
  }, [fight.id]);

  useEffect(() => {
    load();
    const ch = supabase.channel(`pred-${fight.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'predictions', filter: `fight_id=eq.${fight.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fight.id, load]);

  const mine = rows.find((r) => r.user_id === user?.id)?.fighter_id;
  const count = (id) => rows.filter((r) => r.fighter_id === id).length;
  const total = rows.length;
  const open = fight.status === 'scheduled';

  async function vote(fighterId) {
    setErr('');
    const { error } = await supabase.from('predictions')
      .upsert({ fight_id: fight.id, fighter_id: fighterId, user_id: user.id }, { onConflict: 'user_id,fight_id' });
    if (error) setErr('Не удалось сохранить прогноз.');
  }

  return (
    <section className="mb-10">
      <h2 className="mb-1 font-display text-2xl">Прогноз зрителей</h2>
      <p className="mb-4 text-sm text-steel">
        {open ? 'Выберите победителя до начала боя. Голосование бесплатное, без ставок.' : 'Голосование закрыто.'} Всего голосов: {total}
      </p>
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {[fight.a, fight.b].map((f) => {
          const n = count(f.id);
          const pct = total ? Math.round((n / total) * 100) : 0;
          const picked = mine === f.id;
          const correct = fight.status === 'completed' && fight.winner_id === f.id;
          return (
            <div key={f.id} className="bg-paper p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xl">{f.name}</span>
                <span className="font-display text-2xl tabular-nums">{pct}%</span>
              </div>
              <div className="my-3 h-2 bg-mat"><div className="h-2 bg-ink" style={{ width: `${pct}%` }} /></div>
              {open && user && (
                <button onClick={() => vote(f.id)} className={`px-3 py-1.5 text-sm ${picked ? 'bg-ink text-paper' : 'border border-line'}`}>
                  {picked ? 'Ваш выбор ✓' : 'Выбрать'}
                </button>
              )}
              {!open && picked && <span className="text-sm font-semibold">{fight.status === 'completed' ? (correct ? 'Вы угадали ✓' : 'Ваш выбор, не угадали') : 'Ваш выбор'}</span>}
            </div>
          );
        })}
      </div>
      {open && !user && <p className="mt-3 text-sm"><Link href="/login" className="underline">Войдите</Link>, чтобы проголосовать.</p>}
      {err && <p className="mt-2 text-live" role="alert">{err}</p>}
    </section>
  );
}
