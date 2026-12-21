/**
 * Local-only wallet id: a base36 timestamp plus a random suffix.
 * Good enough for a single-device, offline-first database. If sync is
 * ever added, switch this to a real UUID.
 */
export function createWalletId(): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);

  return `wal_${time}${random}`;
}
