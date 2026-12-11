'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { data, error } = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (mode === 'signup' && !data.session) return setMsg('Проверьте почту: мы отправили письмо для подтверждения.');
    router.push('/');
  }

  const input = 'w-full border border-line bg-paper px-3 py-2.5';
  return (
    <main className="mx-auto max-w-sm px-4 py-14">
      <h1 className="mb-6 font-display text-4xl">{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={6} placeholder="Пароль (от 6 символов)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="w-full bg-ink px-3 py-2.5 font-semibold text-paper disabled:opacity-60">
          {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
        </button>
      </form>
      {msg && <p className="mt-4 text-live" role="alert">{msg}</p>}
      <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(''); }} className="mt-6 text-steel underline">
        {mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
      </button>
    </main>
  );
}
