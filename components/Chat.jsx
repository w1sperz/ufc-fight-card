'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function Chat({ eventId }) {
  const { user } = useAuth();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const box = useRef(null);

  useEffect(() => {
    supabase.from('chat_messages').select('*').eq('event_id', eventId)
      .order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => setMsgs((data ?? []).reverse()));
    const ch = supabase.channel(`chat-${eventId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `event_id=eq.${eventId}` },
        (p) => setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new].slice(-50))))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [eventId]);

  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [msgs]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText('');
    await supabase.from('chat_messages').insert({ event_id: eventId, author: user.email.split('@')[0].slice(0, 40), body });
  }

  return (
    <section className="mb-10">
      <h2 className="mb-3 font-display text-2xl">Чат турнира</h2>
      <div ref={box} className="h-64 overflow-y-auto border border-line bg-paper p-4" aria-live="polite">
        {msgs.length === 0 && <p className="text-steel">Сообщений пока нет. Напишите первым.</p>}
        {msgs.map((m) => (
          <p key={m.id} className="mb-1.5"><span className="font-semibold">{m.author}: </span>{m.body}</p>
        ))}
      </div>
      {user ? (
        <form onSubmit={send} className="mt-2 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Сообщение"
            className="min-w-0 flex-1 border border-line bg-paper px-3 py-2" />
          <button className="bg-ink px-4 font-semibold text-paper">Отправить</button>
        </form>
      ) : <p className="mt-2 text-sm"><Link href="/login" className="underline">Войдите</Link>, чтобы писать в чат.</p>}
    </section>
  );
}
