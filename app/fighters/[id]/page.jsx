'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Avatar from '@/components/Avatar';
import FavoriteButton from '@/components/FavoriteButton';
import { FIGHT_SELECT, METHOD, mmss } from '@/lib/format';

const TABS = [['history', 'История боёв'], ['stats', 'Статистика'], ['gear', 'Экипировка'], ['diet', 'Питание'], ['training', 'Тренировки']];
const DAYS = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function DemoNote({ show }) {
  return show ? <p className="mb-3 text-sm text-steel">Демонстрационные данные: не являются реальными.</p> : null;
}

export default function Profile() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('history');

  useEffect(() => {
    (async () => {
      const [f, fights, stats, gear, diet, training, links] = await Promise.all([
        supabase.from('fighters').select('*').eq('id', id).single(),
        supabase.from('fights').select(FIGHT_SELECT).or(`fighter_a_id.eq.${id},fighter_b_id.eq.${id}`).eq('status', 'completed'),
        supabase.from('fight_stats').select('*').eq('fighter_id', id),
        supabase.from('fighter_gear').select('*').eq('fighter_id', id),
        supabase.from('fighter_diet').select('*').eq('fighter_id', id).order('position'),
        supabase.from('fighter_training').select('*').eq('fighter_id', id).order('day_of_week'),
        supabase.from('partner_links').select('*').or(`fighter_id.eq.${id},fighter_id.is.null`),
      ]);
      if (f.error) return setD({ error: true });
      const history = (fights.data ?? []).sort((x, y) => new Date(y.event.date) - new Date(x.event.date));
      setD({ f: f.data, history, stats: stats.data ?? [], gear: gear.data ?? [], diet: diet.data ?? [], training: training.data ?? [], links: links.data ?? [] });
    })();
  }, [id]);

  if (!d) return <p className="p-8 text-steel">Загружаем профиль…</p>;
  if (d.error) return <p className="p-8">Боец не найден. <Link href="/fighters" className="underline">К списку бойцов</Link></p>;

  const { f, history, stats, gear, diet, training, links } = d;
  const sum = (k) => stats.reduce((s, x) => s + x[k], 0);
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
  const wins = history.filter((h) => h.winner_id === f.id);
  const byMethod = Object.entries(METHOD).map(([k, label]) => [label, wins.filter((h) => h.method === k).length]);
  const demo = (arr) => arr.some((x) => x.is_demo);
  const chips = [f.country, f.weight_class, f.height_cm && `рост ${f.height_cm} см`, f.reach_cm && `размах ${f.reach_cm} см`, f.team].filter(Boolean);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <header className="flex items-center gap-5 py-10">
        <Avatar fighter={f} className="size-24 sm:size-32" text="text-3xl" />
        <div>
          <h1 className="font-display text-4xl leading-none sm:text-6xl">{f.name}</h1>
          {f.nickname && <p className="mt-2 text-steel">«{f.nickname}»</p>}
          <p className="mt-2 font-display text-2xl">{f.wins}–{f.losses}</p>
          <div className="mt-3"><FavoriteButton fighterId={f.id} /></div>
        </div>
      </header>
      <p className="mb-2 text-steel">{chips.join(' · ')}</p>
      {f.bio && <p className="mb-8 max-w-prose">{f.bio}</p>}

      <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`whitespace-nowrap px-4 py-2.5 ${tab === k ? 'border-b-4 border-live font-semibold' : 'text-steel hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'history' && (
        history.length ? (
          <ul className="divide-y divide-line border border-line bg-paper">
            {history.map((h) => {
              const me = h.fighter_a_id === f.id ? h.a : h.b;
              const opp = h.fighter_a_id === f.id ? h.b : h.a;
              const won = h.winner_id === me.id;
              return (
                <li key={h.id}>
                  <Link href={`/fights/${h.id}`} className="grid grid-cols-[auto_1fr] items-center gap-4 p-4 hover:bg-mat/60">
                    <span className={`w-24 font-display text-lg ${won ? '' : 'text-steel'}`}>{won ? 'Победа' : 'Поражение'}</span>
                    <span>
                      <span className="font-semibold">против {opp.name}</span>
                      <span className="block text-sm text-steel">
                        {METHOD[h.method] ?? '—'}{h.end_round ? `, раунд ${h.end_round}, ${h.end_time}` : ''} · {h.event.title}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-steel">Завершённых боёв пока нет.</p>
      )}

      {tab === 'stats' && (
        stats.length ? (
          <>
            <DemoNote show={demo(stats)} />
            <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3">
              {[
                ['Точность ударов', pct(sum('sig_strikes_landed'), sum('sig_strikes_attempted'))],
                ['Удары в цель', sum('sig_strikes_landed')],
                ['Точность тейкдаунов', pct(sum('takedowns_landed'), sum('takedowns_attempted'))],
                ['Нокдауны', sum('knockdowns')],
                ['Попытки болевых', sum('submission_attempts')],
                ['Время контроля', mmss(sum('control_time_seconds'))],
                ...byMethod.map(([l, n]) => [`Побед: ${l}`, n]),
              ].map(([k, v]) => (
                <div key={k} className="bg-paper p-4">
                  <dt className="text-sm text-steel">{k}</dt>
                  <dd className="font-display text-3xl">{v}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : <p className="text-steel">Статистики пока нет.</p>
      )}

      {tab === 'gear' && (
        <>
          <DemoNote show={demo(gear)} />
          <ul className="divide-y divide-line border border-line bg-paper">
            {gear.map((g) => (
              <li key={g.id} className="flex justify-between gap-4 p-4">
                <span>{g.item}</span><span className="text-steel">{g.category}</span>
              </li>
            ))}
          </ul>
          {links.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-1 font-display text-xl">Где купить</h3>
              <p className="mb-3 text-sm text-steel">Партнёрские ссылки{demo(links) ? ' (демо-ссылки)' : ''}: при покупке проект может получить комиссию.</p>
              <ul className="divide-y divide-line border border-line bg-paper">
                {links.map((l) => (
                  <li key={l.id}>
                    <a href={l.url} target="_blank" rel="sponsored noopener noreferrer" className="flex justify-between gap-4 p-4 hover:bg-mat/60">
                      <span>{l.title}</span><span className="text-steel">{l.brand}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {tab === 'diet' && (
        <>
          <DemoNote show={demo(diet)} />
          <ul className="divide-y divide-line border border-line bg-paper">
            {diet.map((m) => (
              <li key={m.id} className="grid grid-cols-[6rem_1fr_auto] gap-4 p-4">
                <span className="font-semibold">{m.meal}</span><span>{m.description}</span>
                <span className="text-steel">{m.kcal} ккал</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'training' && (
        <>
          <DemoNote show={demo(training)} />
          <ul className="divide-y divide-line border border-line bg-paper">
            {training.map((t) => (
              <li key={t.id} className="grid grid-cols-[3rem_1fr_auto] gap-4 p-4">
                <span className="font-display">{DAYS[t.day_of_week]}</span>
                <span><span className="font-semibold">{t.session}</span><span className="block text-sm text-steel">{t.focus}</span></span>
                <span className="text-steel">{t.duration_min} мин</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
