'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Avatar from '@/components/Avatar';
import Predictions from '@/components/Predictions';
import FightSummary from '@/components/FightSummary';
import { FIGHT_SELECT, METHOD, mmss, youtubeId } from '@/lib/format';

const ROWS = [
  ['Удары в цель', (s) => `${s.sig_strikes_landed} из ${s.sig_strikes_attempted}`, (s) => s.sig_strikes_landed],
  ['Тейкдауны', (s) => `${s.takedowns_landed} из ${s.takedowns_attempted}`, (s) => s.takedowns_landed],
  ['Нокдауны', (s) => s.knockdowns, (s) => s.knockdowns],
  ['Попытки болевых', (s) => s.submission_attempts, (s) => s.submission_attempts],
  ['Время контроля', (s) => mmss(s.control_time_seconds), (s) => s.control_time_seconds],
];

export default function FightPage() {
  const { id } = useParams();
  const [fight, setFight] = useState(null);
  const [stats, setStats] = useState([]);

  useEffect(() => {
    (async () => {
      const [f, s] = await Promise.all([
        supabase.from('fights').select(FIGHT_SELECT).eq('id', id).single(),
        supabase.from('fight_stats').select('*').eq('fight_id', id),
      ]);
      setFight(f.error ? false : f.data);
      setStats(s.data ?? []);
    })();
  }, [id]);

  if (fight === null) return <p className="p-8 text-steel">Загружаем бой…</p>;
  if (fight === false) return <p className="p-8">Бой не найден.</p>;

  const vid = youtubeId(fight.replay_url);
  const sa = stats.find((s) => s.fighter_id === fight.a.id);
  const sb = stats.find((s) => s.fighter_id === fight.b.id);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <header className="py-10">
        <p className="text-steel">{fight.event.title}</p>
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {[fight.a, fight.b].map((f, i) => (
            <Link key={f.id} href={`/fighters/${f.id}`} className={`flex items-center gap-3 ${i === 0 ? 'flex-row-reverse text-right' : ''} ${fight.winner_id && fight.winner_id !== f.id ? 'opacity-45' : ''}`}>
              <Avatar fighter={f} className="size-14 sm:size-20" />
              <span className={`font-display text-xl leading-tight sm:text-4xl ${fight.winner_id === f.id ? 'underline decoration-live decoration-4 underline-offset-4' : ''}`}>{f.name}</span>
            </Link>
          )).flatMap((el, i) => (i === 0 ? [el, <span key="vs" className="font-display text-steel">vs</span>] : [el]))}
        </div>
        {fight.status === 'completed' && (
          <p className="mt-5">
            Победа: {fight.winner_id === fight.a.id ? fight.a.name : fight.b.name}
            {fight.method ? `, ${METHOD[fight.method]}` : ''}
            {fight.end_round ? `, раунд ${fight.end_round}, ${fight.end_time}` : ''}
          </p>
        )}
      </header>

      <Predictions fight={fight} />

      {vid && (
        <section className="mb-10">
          <h2 className="mb-3 font-display text-2xl">Запись боя</h2>
          <iframe
            className="aspect-video w-full bg-ink"
            src={`https://www.youtube-nocookie.com/embed/${vid}`}
            title="Запись боя"
            allow="accelerometer; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <a href={fight.replay_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-steel underline">
            Если видео не загружается, открыть на YouTube
          </a>
        </section>
      )}

      {fight.status === 'completed' && <FightSummary fightId={fight.id} />}

      {sa && sb && (
        <section>
          <h2 className="mb-1 font-display text-2xl">Статистика боя</h2>
          {(sa.is_demo || sb.is_demo) && <p className="mb-4 text-sm text-steel">Демонстрационные данные: не являются реальными.</p>}
          <ul className="divide-y divide-line border border-line bg-paper">
            {ROWS.map(([label, show, num]) => {
              const x = num(sa), y = num(sb), total = x + y || 1;
              return (
                <li key={label} className="p-4">
                  <div className="mb-2 grid grid-cols-[1fr_auto_1fr] gap-3 text-sm">
                    <span className="font-semibold">{show(sa)}</span>
                    <span className="text-steel">{label}</span>
                    <span className="text-right font-semibold">{show(sb)}</span>
                  </div>
                  <div className="flex h-2 gap-1" aria-hidden>
                    <div className="bg-ink" style={{ width: `${(x / total) * 100}%` }} />
                    <div className="bg-steel/50" style={{ width: `${(y / total) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
