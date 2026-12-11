'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function Sponsor() {
  const [s, setS] = useState(null);
  useEffect(() => {
    supabase.from('sponsors').select('*').limit(1).then(({ data }) => setS(data?.[0] ?? null));
  }, []);
  if (!s) return null;
  return (
    <a href={s.url ?? '#'} target="_blank" rel="sponsored noopener noreferrer"
      className="mb-10 block border border-line bg-paper px-4 py-3 hover:bg-mat/60">
      <span className="text-xs text-steel">Партнёр турнира{s.is_demo ? ' (демо)' : ''}</span>
      <span className="block font-display text-xl">{s.name}</span>
      {s.tagline && <span className="text-sm text-steel">{s.tagline}</span>}
    </a>
  );
}
