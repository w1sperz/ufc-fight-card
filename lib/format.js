export const METHOD = { KO: 'нокаут', Submission: 'сабмишн', Decision: 'решение судей' };

export function initials(name) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('');
}

export function mmss(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function youtubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1);
    return u.searchParams.get('v');
  } catch { return null; }
}

export const FIGHT_SELECT =
  '*, a:fighters!fighter_a_id(*), b:fighters!fighter_b_id(*), event:events(title, date)';
