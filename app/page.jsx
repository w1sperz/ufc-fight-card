'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Player from '@/components/Player';
import Countdown from '@/components/Countdown';
import FightRow from '@/components/FightRow';
import Chat from '@/components/Chat';
import Sponsor from '@/components/Sponsor';
import { downloadIcs } from '@/lib/ics';

const FIGHTS = '*, a:fighters!fighter_a_id(*), b:fighters!fighter_b_id(*)';

function pickEvent(events) {
  const byDate = (x, y) => new Date(x.date) - new Date(y.date);
  return (
    events.find((e) => e.status === 'live') ??
    events.filter((e) => e.status === 'upcoming').sort(byDate)[0] ??
    [...events].sort(byDate).at(-1)
  );
}

export default function Home() {
  const [event, setEvent] = useState(null);
  const [fights, setFights] = useState([]);
  const [state, setState] = useState('loading'); // loading | ready | empty | error

  const load = useCallback(async () => {
    const { data: events, error } = await supabase.from('events').select('*');
    if (error) return setState('error');
    if (!events.length) return setState('empty');
    const ev = pickEvent(events);
    const { data, error: e2 } = await supabase
      .from('fights').select(FIGHTS).eq('event_id', ev.id).order('position');
    if (e2) return setState('error');
    setEvent(ev); setFights(data); setState('ready');
  }, []);

  useEffect(() => {
    load();
    // Realtime: любое изменение боёв или турнира → перезагружаем данные
    const channel = supabase
      .channel('fight-card')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fights' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load]);

  if (state === 'loading') return <p className="p-8 text-steel">Загружаем турнир…</p>;
  if (state === 'error') return <p className="p-8">Не удалось загрузить данные. Обновите страницу.</p>;
  if (state === 'empty') return <p className="p-8">Турниров пока нет. Добавьте первый в админке.</p>;

  const main = fights.filter((f) => f.card_type === 'main');
  const prelims = fights.filter((f) => f.card_type === 'prelims');
  const date = new Date(event.date).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' });

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <header className="pt-10 pb-6">
        <h1 className="font-display text-4xl leading-none sm:text-6xl">{event.title}</h1>
        <p className="mt-3 text-steel">{date}</p>
        {event.status !== 'finished' && (
          <button onClick={() => downloadIcs(event)} className="mt-4 border border-ink px-3 py-1.5 text-sm">
            Добавить в календарь
          </button>
        )}
      </header>

      <section className="mb-10" aria-label="Трансляция">
        {event.status === 'live' && (
          <>
            <div className="mb-3 flex items-center gap-2 font-semibold text-live">
              <span className="pulse-live size-2.5 rounded-full bg-live" /> Прямой эфир
            </div>
            {event.stream_url ? <Player src={event.stream_url} /> : <p className="text-steel">Ссылка на трансляцию не добавлена.</p>}
          </>
        )}
        {event.status === 'upcoming' && <div className="py-4"><Countdown to={event.date} /></div>}
        {event.status === 'finished' && <p className="text-lg">Турнир завершён.</p>}
      </section>

      {[['Главный кард', main], ['Предварительный кард', prelims]].map(([title, list]) =>
        list.length ? (
          <section key={title} className="mb-10">
            <h2 className="mb-3 font-display text-2xl">{title}</h2>
            <ul className="divide-y divide-line border border-line">
              {list.map((f) => <FightRow key={f.id} fight={f} />)}
            </ul>
          </section>
        ) : null
      )}

      <Sponsor />
      <Chat eventId={event.id} />
    </main>
  );
}
