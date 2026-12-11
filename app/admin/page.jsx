'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { FIGHT_SELECT, METHOD } from '@/lib/format';

const box = 'border border-line bg-paper p-4 sm:p-5';
const input = 'w-full border border-line bg-paper px-3 py-2';
const btn = 'bg-ink px-4 py-2 font-semibold text-paper disabled:opacity-50';
const btnLight = 'border border-ink px-4 py-2 font-semibold disabled:opacity-50';

function Field({ label, children }) {
  return <label className="block"><span className="mb-1 block text-sm text-steel">{label}</span>{children}</label>;
}

export default function Admin() {
  const { user, isAdmin, ready } = useAuth();
  const [events, setEvents] = useState([]);
  const [fighters, setFighters] = useState([]);
  const [fights, setFights] = useState([]);
  const [eventId, setEventId] = useState('');
  const [note, setNote] = useState(null); // { text, error }
  const [busy, setBusy] = useState(false);

  const loadBase = useCallback(async () => {
    const [e, f] = await Promise.all([
      supabase.from('events').select('*').order('date', { ascending: false }),
      supabase.from('fighters').select('*').order('name'),
    ]);
    setEvents(e.data ?? []);
    setFighters(f.data ?? []);
    setEventId((cur) => cur || (e.data?.find((x) => x.status !== 'finished') ?? e.data?.[0])?.id || '');
  }, []);

  const loadFights = useCallback(async () => {
    if (!eventId) return setFights([]);
    const { data } = await supabase.from('fights').select(FIGHT_SELECT).eq('event_id', eventId).order('position');
    setFights(data ?? []);
  }, [eventId]);

  useEffect(() => { if (isAdmin) loadBase(); }, [isAdmin, loadBase]);
  useEffect(() => { if (isAdmin) loadFights(); }, [isAdmin, loadFights]);

  // Выполняет действие, показывает результат и обновляет данные
  async function run(fn, okText) {
    setBusy(true); setNote(null);
    try {
      const res = await fn();
      if (res?.error) setNote({ text: res.error.message, error: true });
      else { setNote({ text: okText }); await Promise.all([loadBase(), loadFights()]); }
      return !res?.error;
    } finally { setBusy(false); }
  }

  if (!ready) return <p className="p-8 text-steel">Проверяем доступ…</p>;
  if (!user) return <p className="p-8"><Link href="/login" className="underline">Войдите</Link>, чтобы открыть админку.</p>;
  if (!isAdmin) return <p className="p-8">У этого аккаунта нет прав администратора.</p>;

  const event = events.find((e) => e.id === eventId);
  const anyLive = fights.some((f) => f.status === 'live');

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 pb-20 sm:px-6">
      <h1 className="pt-10 font-display text-4xl sm:text-5xl">Админка</h1>

      {note && <p role="status" className={`border px-4 py-3 ${note.error ? 'border-live text-live' : 'border-ink'}`}>{note.text}</p>}

      <section className={box}>
        <h2 className="mb-3 font-display text-2xl">Турнир</h2>
        <select className={input} value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Турнир">
          {events.map((e) => <option key={e.id} value={e.id}>{e.title} ({e.status})</option>)}
        </select>
        {event && (
          <div className="mt-4 space-y-3">
            <StreamEditor key={event.id} event={event} busy={busy} run={run} />
            <div className="flex flex-wrap gap-2">
              {event.status === 'upcoming' && <button disabled={busy} className={btn} onClick={() => run(() => supabase.from('events').update({ status: 'live' }).eq('id', event.id), 'Турнир в эфире')}>Начать турнир (в эфир)</button>}
              {event.status === 'live' && <button disabled={busy} className={btnLight} onClick={() => run(() => supabase.from('events').update({ status: 'finished' }).eq('id', event.id), 'Турнир завершён')}>Завершить турнир</button>}
              {event.status === 'finished' && <button disabled={busy} className={btnLight} onClick={() => run(() => supabase.from('events').update({ status: 'upcoming' }).eq('id', event.id), 'Турнир возвращён в ожидание')}>Вернуть в ожидание</button>}
            </div>
          </div>
        )}
      </section>

      <section className={box}>
        <h2 className="mb-3 font-display text-2xl">Бои турнира</h2>
        {fights.length === 0 && <p className="text-steel">В этом турнире пока нет боёв.</p>}
        <ul className="divide-y divide-line">
          {fights.map((f) => <FightControl key={f.id} fight={f} anyLive={anyLive} busy={busy} run={run} />)}
        </ul>
      </section>

      <NewFight eventId={eventId} fighters={fighters} busy={busy} run={run} />
      <NewEvent busy={busy} run={run} onCreated={setEventId} />
      <NewFighter busy={busy} run={run} />
    </main>
  );
}

function StreamEditor({ event, busy, run }) {
  const [url, setUrl] = useState(event.stream_url ?? '');
  return (
    <div className="flex gap-2">
      <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Ссылка на трансляцию (.m3u8)" aria-label="Ссылка на трансляцию" />
      <button disabled={busy} className={btnLight} onClick={() => run(() => supabase.from('events').update({ stream_url: url || null }).eq('id', event.id), 'Ссылка сохранена')}>Сохранить</button>
    </div>
  );
}

function FightControl({ fight, anyLive, busy, run }) {
  const [finishing, setFinishing] = useState(false);
  const [winner, setWinner] = useState(fight.a.id);
  const [method, setMethod] = useState('KO');
  const [round, setRound] = useState(1);
  const [time, setTime] = useState('');
  const [replay, setReplay] = useState(fight.replay_url ?? '');

  const setStatus = (status, text) => run(() => supabase.from('fights').update({ status }).eq('id', fight.id), text);

  async function finish() {
    const win = winner === fight.a.id ? fight.a : fight.b;
    const lose = winner === fight.a.id ? fight.b : fight.a;
    const ok = await run(async () => {
      const r = await supabase.from('fights').update({
        status: 'completed', winner_id: winner, method,
        end_round: Number(round) || null, end_time: time || null,
      }).eq('id', fight.id);
      if (r.error) return r;
      await supabase.from('fighters').update({ wins: win.wins + 1 }).eq('id', win.id);
      return supabase.from('fighters').update({ losses: lose.losses + 1 }).eq('id', lose.id);
    }, `Бой завершён: победил ${win.name}`);
    if (ok) setFinishing(false);
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-semibold">{fight.a.name} vs {fight.b.name}</span>
          <span className="ml-2 text-sm text-steel">{fight.card_type === 'main' ? 'главный кард' : 'предварительный'} · {fight.status}</span>
        </div>
        <div className="flex gap-2">
          {fight.status === 'scheduled' && <button disabled={busy || anyLive} title={anyLive ? 'Сначала завершите текущий бой' : ''} className={btn} onClick={() => setStatus('live', 'Бой начался')}>Начать бой</button>}
          {fight.status === 'live' && <>
            <button disabled={busy} className={btn} onClick={() => setFinishing((v) => !v)}>Завершить бой</button>
            <button disabled={busy} className={btnLight} onClick={() => setStatus('scheduled', 'Бой возвращён в расписание')}>Отменить старт</button>
          </>}
        </div>
      </div>

      {finishing && fight.status === 'live' && (
        <div className="mt-4 grid gap-3 bg-mat p-4 sm:grid-cols-4">
          <Field label="Победитель">
            <select className={input} value={winner} onChange={(e) => setWinner(e.target.value)}>
              <option value={fight.a.id}>{fight.a.name}</option>
              <option value={fight.b.id}>{fight.b.name}</option>
            </select>
          </Field>
          <Field label="Метод">
            <select className={input} value={method} onChange={(e) => setMethod(e.target.value)}>
              {Object.entries(METHOD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Раунд"><input className={input} type="number" min="1" max="5" value={round} onChange={(e) => setRound(e.target.value)} /></Field>
          <Field label="Время (м:сс)"><input className={input} placeholder="2:42" pattern="\d:\d{2}" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <button disabled={busy} className={`${btn} sm:col-span-4`} onClick={finish}>Подтвердить результат</button>
        </div>
      )}

      {fight.status === 'completed' && (
        <div className="mt-3 flex gap-2">
          <input className={input} value={replay} onChange={(e) => setReplay(e.target.value)} placeholder="Ссылка на запись боя (YouTube)" aria-label="Ссылка на запись" />
          <button disabled={busy} className={btnLight} onClick={() => run(() => supabase.from('fights').update({ replay_url: replay || null }).eq('id', fight.id), 'Запись сохранена')}>Сохранить</button>
        </div>
      )}
    </li>
  );
}

function NewFight({ eventId, fighters, busy, run }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [card, setCard] = useState('prelims');
  const [pos, setPos] = useState(1);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!eventId) return setErr('Сначала выберите турнир.');
    if (!a || !b || a === b) return setErr('Выберите двух разных бойцов.');
    setErr('');
    const ok = await run(() => supabase.from('fights').insert({
      event_id: eventId, fighter_a_id: a, fighter_b_id: b, card_type: card, position: Number(pos) || 0,
    }), 'Бой добавлен');
    if (ok) { setA(''); setB(''); }
  }

  const options = <>{<option value="">Выберите бойца</option>}{fighters.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</>;
  return (
    <form onSubmit={submit} className={box}>
      <h2 className="mb-3 font-display text-2xl">Добавить бой в выбранный турнир</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Боец A"><select className={input} value={a} onChange={(e) => setA(e.target.value)}>{options}</select></Field>
        <Field label="Боец B"><select className={input} value={b} onChange={(e) => setB(e.target.value)}>{options}</select></Field>
        <Field label="Кард">
          <select className={input} value={card} onChange={(e) => setCard(e.target.value)}>
            <option value="main">Главный</option><option value="prelims">Предварительный</option>
          </select>
        </Field>
        <Field label="Порядок в карде"><input className={input} type="number" min="0" value={pos} onChange={(e) => setPos(e.target.value)} /></Field>
      </div>
      {err && <p className="mt-3 text-live" role="alert">{err}</p>}
      <button disabled={busy} className={`${btn} mt-4`}>Добавить бой</button>
    </form>
  );
}

function NewEvent({ busy, run, onCreated }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [stream, setStream] = useState('');

  async function submit(e) {
    e.preventDefault();
    const ok = await run(async () => {
      const r = await supabase.from('events').insert({
        title, date: new Date(date).toISOString(), stream_url: stream || null,
      }).select('id').single();
      if (!r.error) onCreated(r.data.id);
      return r;
    }, 'Турнир создан');
    if (ok) { setTitle(''); setDate(''); setStream(''); }
  }

  return (
    <form onSubmit={submit} className={box}>
      <h2 className="mb-3 font-display text-2xl">Создать турнир</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Название"><input required className={input} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Дата и время"><input required type="datetime-local" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Ссылка на трансляцию (необязательно)"><input className={input} value={stream} onChange={(e) => setStream(e.target.value)} placeholder="https://…/stream.m3u8" /></Field></div>
      </div>
      <button disabled={busy} className={`${btn} mt-4`}>Создать турнир</button>
    </form>
  );
}

function NewFighter({ busy, run }) {
  const empty = { name: '', nickname: '', weight_class: '', country: '', wins: 0, losses: 0 };
  const [v, setV] = useState(empty);
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (file && (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024)) {
      return setErr('Фото должно быть изображением до 5 МБ.');
    }
    const ok = await run(async () => {
      let photo_url = null;
      if (file) {
        const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `fighters/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from('media').upload(path, file, { contentType: file.type });
        if (up.error) return up;
        photo_url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
      }
      return supabase.from('fighters').insert({
        name: v.name, nickname: v.nickname || null, weight_class: v.weight_class || null,
        country: v.country || null, wins: Number(v.wins) || 0, losses: Number(v.losses) || 0, photo_url,
      });
    }, 'Боец добавлен');
    if (ok) { setV(empty); setFile(null); e.target.reset(); }
  }

  return (
    <form onSubmit={submit} className={box}>
      <h2 className="mb-3 font-display text-2xl">Добавить бойца</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Имя"><input required className={input} value={v.name} onChange={set('name')} /></Field>
        <Field label="Прозвище"><input className={input} value={v.nickname} onChange={set('nickname')} /></Field>
        <Field label="Весовая категория"><input className={input} value={v.weight_class} onChange={set('weight_class')} /></Field>
        <Field label="Страна"><input className={input} value={v.country} onChange={set('country')} /></Field>
        <Field label="Победы"><input type="number" min="0" className={input} value={v.wins} onChange={set('wins')} /></Field>
        <Field label="Поражения"><input type="number" min="0" className={input} value={v.losses} onChange={set('losses')} /></Field>
        <div className="sm:col-span-2"><Field label="Фото (загрузится в облачное хранилище)"><input type="file" accept="image/*" className={input} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field></div>
      </div>
      {err && <p className="mt-3 text-live" role="alert">{err}</p>}
      <button disabled={busy} className={`${btn} mt-4`}>Добавить бойца</button>
    </form>
  );
}
