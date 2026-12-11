'use client';
import { useEffect, useState } from 'react';

export default function Countdown({ to }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now === null) return <div className="h-40" />;
  const left = Math.max(0, new Date(to).getTime() - now);
  const parts = [
    [Math.floor(left / 864e5), 'дн'],
    [Math.floor(left / 36e5) % 24, 'ч'],
    [Math.floor(left / 6e4) % 60, 'мин'],
    [Math.floor(left / 1e3) % 60, 'сек'],
  ];

  return (
    <div className="flex items-end gap-4 sm:gap-8" role="timer" aria-label="До начала турнира">
      {parts.map(([v, label]) => (
        <div key={label} className="flex items-baseline gap-1.5">
          <span className="font-display text-6xl tabular-nums leading-none sm:text-8xl">
            {String(v).padStart(2, '0')}
          </span>
          <span className="text-sm text-steel sm:text-base">{label}</span>
        </div>
      ))}
    </div>
  );
}
