/**
 * A local-only id: the prefix, a base36 timestamp and a random suffix. Good
 * enough for a single-device, offline-first database. If sync is ever added,
 * switch to real UUIDs.
 */
export function createId(prefix: string): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);

  return `${prefix}_${time}${random}`;
}
