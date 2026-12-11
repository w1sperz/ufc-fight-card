import { initials } from '@/lib/format';

export default function Avatar({ fighter, className = 'size-12 sm:size-16', text = 'text-sm sm:text-lg' }) {
  return fighter.photo_url ? (
    <img src={fighter.photo_url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <div className={`${className} ${text} grid shrink-0 place-items-center rounded-full bg-ink font-display text-paper`}>
      {initials(fighter.name)}
    </div>
  );
}
