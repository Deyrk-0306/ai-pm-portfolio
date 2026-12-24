/** Counts for one day. Called with synchronous storage, so check and increment cannot interleave. */
export function take(kv, visitor, day, limits, now = Date.now()) {
  if (kv.get('day') !== day) {
    for (const [key] of [...kv.list()]) kv.delete(key);
    kv.put('day', day);
  }
  const site = kv.get('site') ?? 0;
  if (!(site < limits.site)) return 'site_day';
  const seen = kv.get(`v:${visitor}`) ?? { count: 0, recent: [] };
  if (!(seen.count < limits.ip)) return 'visitor_day';
  const recent = seen.recent.filter(time => time > now - 60_000);
  if (!(recent.length < limits.minute)) return 'visitor_minute';
  kv.put(`v:${visitor}`, { count: seen.count + 1, recent: [...recent, now] });
  kv.put('site', site + 1);
  return 'ok';
}
