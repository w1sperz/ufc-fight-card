'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function FightSummary({ fightId }) {
  const { user, isPro } = useAuth();
  const [text, setText] = useState('');
  const [state, setState] = useState('idle'); // idle | loading | error
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!isPro) return;
    supabase.from('fight_summaries').select('summary').eq('fight_id', fightId).maybeSingle()
      .then(({ data }) => data && setText(data.summary));
  }, [fightId, isPro]);

  async function generate() {
    setState('loading'); setErr('');
    const { data, error } = await supabase.functions.invoke('fight-summary', { body: { fight_id: fightId } });
    if (error || data?.error) {
      setState('error');
      setErr(data?.error ?? 'Сводка недоступна. Попробуйте позже.');
      return;
    }
    setText(data.summary); setState('idle');
  }

  return (
    <section className="mb-10">
      <h2 className="mb-3 font-display text-2xl">ИИ-сводка боя <span className="align-middle text-sm text-live">Pro</span></h2>
      {!user && <p><Link href="/login" className="underline">Войдите</Link> и оформите Pro, чтобы читать сводки.</p>}
      {user && !isPro && <p>Сводки доступны в подписке. <Link href="/pro" className="underline">Узнать о Pro</Link></p>}
      {isPro && text && <p className="max-w-prose border-l-4 border-ink bg-paper p-4">{text}</p>}
      {isPro && !text && (
        <button onClick={generate} disabled={state === 'loading'} className="bg-ink px-4 py-2 font-semibold text-paper disabled:opacity-60">
          {state === 'loading' ? 'Готовим сводку…' : 'Сгенерировать сводку'}
        </button>
      )}
      {err && <p className="mt-2 text-live" role="alert">{err}</p>}
    </section>
  );
}
