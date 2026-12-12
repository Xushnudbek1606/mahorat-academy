/**
 * Local progress (no account needed): best stars per level, total virtual salary,
 * and the daily "shift streak". Stored in localStorage.
 */
const KEY = 'mahorat.sim.progress';

export interface LevelBest { stars: number; coins: number }
interface Progress {
  best: Record<string, LevelBest>;
  totalCoins: number;
  /** YYYY-MM-DD dates on which at least one shift was finished */
  days: string[];
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { best: {}, totalCoins: 0, days: [], ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { best: {}, totalCoins: 0, days: [] };
}

function save(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Number of consecutive days (ending today or yesterday) with a finished shift. */
export function streakFrom(days: string[], today = new Date()): number {
  const set = new Set(days);
  const d = new Date(today);
  if (!set.has(localDay(d))) d.setDate(d.getDate() - 1); // streak still alive until tonight
  let n = 0;
  while (set.has(localDay(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function getProgress() {
  const p = load();
  return { ...p, streak: streakFrom(p.days) };
}

export function recordShift(levelId: string, stars: number, coins: number) {
  const p = load();
  const prev = p.best[levelId];
  p.best[levelId] = { stars: Math.max(prev?.stars ?? 0, stars), coins: Math.max(prev?.coins ?? 0, coins) };
  p.totalCoins += coins;
  const today = localDay();
  if (!p.days.includes(today)) p.days = [...p.days, today].slice(-60);
  save(p);
  return { ...p, streak: streakFrom(p.days) };
}
