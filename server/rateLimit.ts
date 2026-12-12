/** Tiny in-memory "N per day per key" limiter. Resets on restart; fine for one small server. */
const buckets = new Map<string, { day: string; count: number }>();

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Returns remaining uses after this one, or -1 if the limit is already reached. */
export function take(key: string, limit: number): number {
  const d = today();
  const b = buckets.get(key);
  if (!b || b.day !== d) {
    buckets.set(key, { day: d, count: 1 });
    if (buckets.size > 50_000) buckets.clear(); // memory safety
    return limit - 1;
  }
  if (b.count >= limit) return -1;
  b.count++;
  return limit - b.count;
}
