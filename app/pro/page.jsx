'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const PERKS = [
  'ИИ-сводки каждого завершённого боя',
  'Расширенное сравнение бойцов: точность ударов и тейкдаунов',
  'Приоритетная поддержка проекта и новые функции первыми',
];

export default function Pro() {
  const { user, isPro, refresh } = useAuth();
  const [busy, setBusy] = useState(false);

  async function toggle(on) {
    setBusy(true);
    await supabase.rpc('set_demo_pro', { p: on });
    await refresh();
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-5xl">Fight Card Pro</h1>
      <p className="mt-3 text-steel">Основное в проекте бесплатно: расписание, трансляции, профили, прогнозы и чат. Pro добавляет глубину.</p>
      <ul className="my-8 space-y-2 border border-line bg-paper p-5">
        {PERKS.map((p) => <li key={p}>✓ {p}</li>)}
      </ul>
      <p className="font-display text-3xl">990 ₸ <span className="text-base text-steel">/ месяц (демо-цена)</span></p>
      <div className="mt-6">
        {!user && <Link href="/login" className="bg-ink px-5 py-3 font-semibold text-paper">Войти и оформить</Link>}
        {user && !isPro && <button disabled={busy} onClick={() => toggle(true)} className="bg-ink px-5 py-3 font-semibold text-paper disabled:opacity-60">Оформить Pro (демо)</button>}
        {user && isPro && <button disabled={busy} onClick={() => toggle(false)} className="border border-ink px-5 py-3 font-semibold disabled:opacity-60">Отключить Pro (демо)</button>}
      </div>
      <p className="mt-6 text-sm text-steel">
        Это учебная версия: настоящая оплата не подключена, кнопка просто переключает статус подписки. В рабочей версии здесь был бы платёжный провайдер.
      </p>
    </main>
  );
}
