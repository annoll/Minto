/** A name such as "minto-backup-2026-12-29-0751.json". */
export function fileName(kind: string, extension: string, now: number = Date.now()) {
  const date = new Date(now);
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  return `minto-${kind}-${day}-${pad(date.getHours())}${pad(date.getMinutes())}.${extension}`;
}
