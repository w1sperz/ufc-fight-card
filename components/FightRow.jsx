'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import Avatar from './Avatar';
import { METHOD } from '@/lib/format';

function Fighter({ f, fight, align }) {
  const done = fight.status === 'completed';
  const won = done && fight.winner_id === f.id;
  const lost = done && fight.winner_id && fight.winner_id !== f.id;
  const right = align === 'right';
  const { favs } = useAuth();

  return (
    <div className={`flex min-w-0 items-center gap-3 ${right ? 'flex-row-reverse text-right' : ''} ${lost ? 'opacity-45' : ''}`}>
      <Avatar fighter={f} />
      <div className="min-w-0">
        <div className={`font-display text-lg leading-tight sm:text-2xl ${won ? 'underline decoration-live decoration-4 underline-offset-4' : ''}`}>
          {favs.has(f.id) && <span title="Вы следите" className="mr-1 text-live">★</span>}{f.name}
        </div>
        <div className="truncate text-xs text-steel sm:text-sm">
          {f.nickname ? `«${f.nickname}» · ` : ''}{f.wins}–{f.losses}
        </div>
      </div>
    </div>
  );
}

export default function FightRow({ fight }) {
  const live = fight.status === 'live';
  const done = fight.status === 'completed';
  return (
    <li className={`bg-paper ${live ? 'border-l-8 border-live' : 'border-l-8 border-transparent'}`}>
      <Link href={`/fights/${fight.id}`} className="block px-4 py-4 hover:bg-mat/60 sm:px-6 sm:py-5">
        {live && (
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-live">
            <span className="pulse-live size-2.5 rounded-full bg-live" /> Сейчас в октагоне
          </div>
        )}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
          <Fighter f={fight.a} fight={fight} align="right" />
          <div className="w-16 text-center text-xs text-steel sm:w-24 sm:text-sm">
            {done && fight.method ? METHOD[fight.method] : <span className="font-display text-base text-ink sm:text-xl">vs</span>}
            {done && fight.end_round ? <div>р. {fight.end_round}, {fight.end_time}</div> : null}
          </div>
          <Fighter f={fight.b} fight={fight} align="left" />
        </div>
      </Link>
    </li>
  );
}
