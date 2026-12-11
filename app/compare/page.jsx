'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Avatar from '@/components/Avatar';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);

export default function Compare() {
  const { isPro } = useAuth();
  const [list, setList] = useState([]);
  const [ids, setIds] = useState(['', '']);
  const [stats, setStats] = useState({});

  useEffect(() => {
    supabase.from('fighters').select('*').order('name').then(({ data }) => setList(data ?? []));
    supabase.from('fight_stats').select('*').then(({ data }) => {
      const m = {};
      (data ?? []).forEach((s) => {
        const o = (m[s.fighter_id] ??= { sl: 0, sa: 0, tl: 0, ta: 0 });
        o.sl += s.sig_strikes_landed; o.sa += s.sig_strikes_attempted;
        o.tl += s.takedowns_landed; o.ta += s.takedowns_attempted;
      });
      setStats(m);
    });
  }, []);

  const [a, b] = ids.map((id) => list.find((f) => f.id === id));
  const winRate = (f) => pct(f.wins, f.wins + f.losses);
  const acc = (f, x, y) => (stats[f.id] ? pct(stats[f.id][x], stats[f.id][y]) : null);
  const show = (v, suffix = '') => (v === null || v === undefined ? '—' : `${v}${suffix}`);

  const free = [
    ['Рекорд', (f) => `${f.wins}–${f.losses}`],
    ['Процент побед', (f) => show(winRate(f), '%')],
    ['Рост', (f) => show(f.height_cm, ' см')],
    ['Размах рук', (f) => show(f.reach_cm, ' см')],
    ['Весовая категория', (f) => show(f.weight_class)],
    ['Страна', (f) => show(f.country)],
  ];
  const pro = [
    ['Точность ударов', (f) => show(acc(f, 'sl', 'sa'), '%')],
    ['Точность тейкдаунов', (f) => show(acc(f, 'tl', 'ta'), '%')],
  ];

  const select = 'w-full border border-line bg-paper px-3 py-2.5';
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <h1 className="py-10 font-display text-4xl sm:text-5xl">Сравнение бойцов</h1>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <select key={i} className={select} value={ids[i]} aria-label={`Боец ${i + 1}`}
            onChange={(e) => setIds((p) => p.map((v, j) => (j === i ? e.target.value : v)))}>
            <option value="">Выберите бойца</option>
            {list.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        ))}
      </div>

      {a && b ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-4">
            {[a, b].map((f) => (
              <Link key={f.id} href={`/fighters/${f.id}`} className="flex flex-col items-center gap-2 text-center">
                <Avatar fighter={f} className="size-20" text="text-2xl" />
                <span className="font-display text-xl">{f.name}</span>
              </Link>
            ))}
          </div>
          <ul className="divide-y divide-line border border-line bg-paper">
            {free.map(([label, fn]) => (
              <li key={label} className="grid grid-cols-[1fr_auto_1fr] gap-3 p-4">
                <span className="font-semibold">{fn(a)}</span>
                <span className="text-sm text-steel">{label}</span>
                <span className="text-right font-semibold">{fn(b)}</span>
              </li>
            ))}
            {isPro ? pro.map(([label, fn]) => (
              <li key={label} className="grid grid-cols-[1fr_auto_1fr] gap-3 p-4">
                <span className="font-semibold">{fn(a)}</span>
                <span className="text-sm text-steel">{label} <span className="text-live">Pro</span></span>
                <span className="text-right font-semibold">{fn(b)}</span>
              </li>
            )) : (
              <li className="p-4 text-center text-sm text-steel">
                Точность ударов и тейкдаунов доступна в <Link href="/pro" className="underline">Pro</Link>.
              </li>
            )}
          </ul>
        </>
      ) : <p className="text-steel">Выберите двух бойцов, чтобы сравнить их.</p>}
    </main>
  );
}
