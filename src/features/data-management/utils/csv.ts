/** Reading and writing CSV text (RFC 4180), with no I/O. */

/** The separator the first line uses most, outside quotes. */
function detectDelimiter(text: string) {
  const counts = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;

  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (char === "\n" || char === "\r") break;
    else if (char in counts) counts[char as keyof typeof counts] += 1;
  }

  return (Object.keys(counts) as (keyof typeof counts)[]).reduce((best, next) =>
    counts[next] > counts[best] ? next : best,
  );
}

/** The rows of a CSV file. Blank lines are left out. */
export function parseCsv(input: string): string[][] {
  // Excel starts UTF-8 files with a byte order mark.
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const endRow = () => {
    row.push(cell);
    if (row.some((value) => value.trim() !== "")) rows.push(row);
    row = [];
    cell = "";
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      endRow();
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error("A quoted value never ends.");
  endRow();

  return rows;
}

export function toCsv(rows: readonly (readonly string[])[]) {
  return rows
    .map((row) =>
      row
        .map((cell) => (/[",;\t\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell))
        .join(","),
    )
    .join("\r\n");
}

/** Keeps a spreadsheet from running typed text as a formula. */
export function protectText(value: string) {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function unprotectText(value: string) {
  return /^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value;
}
