'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';

const Ctx = createContext({ user: null, isPro: false, isAdmin: false, ready: false, favs: new Set() });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isPro, setPro] = useState(false);
  const [isAdmin, setAdmin] = useState(false);
  const [ready, setReady] = useState(false);
  const [favs, setFavs] = useState(new Set());

  const loadUserData = useCallback(async (u) => {
    if (!u) {
      setPro(false); setAdmin(false); setFavs(new Set()); setReady(true);
      return;
    }
    const [p, f, a] = await Promise.all([
      supabase.from('profiles').select('is_pro').eq('user_id', u.id).maybeSingle(),
      supabase.from('favorites').select('fighter_id'),
      supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle(),
    ]);
    setPro(!!p.data?.is_pro);
    setAdmin(!!a.data);
    setFavs(new Set((f.data ?? []).map((x) => x.fighter_id)));
    setReady(true);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      loadUserData(u);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setTimeout(() => loadUserData(u), 0); // не вызываем запросы прямо внутри колбэка
    });
    return () => sub.subscription.unsubscribe();
  }, [loadUserData]);

  const toggleFav = useCallback(async (fighterId) => {
    if (!user) return false;
    const has = favs.has(fighterId);
    setFavs((prev) => {
      const next = new Set(prev);
      has ? next.delete(fighterId) : next.add(fighterId);
      return next;
    });
    const { error } = has
      ? await supabase.from('favorites').delete().eq('fighter_id', fighterId)
      : await supabase.from('favorites').insert({ fighter_id: fighterId });
    if (error) loadUserData(user);
    return true;
  }, [user, favs, loadUserData]);

  return (
    <Ctx.Provider value={{ user, isPro, isAdmin, ready, favs, toggleFav, refresh: () => loadUserData(user) }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
