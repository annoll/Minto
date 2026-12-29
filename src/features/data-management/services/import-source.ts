/** Reading a CSV file and what its rows are matched against. */
import { listSubcategories } from "../../categories/services/category-service";
import {
  listCategories,
  listTransactions,
} from "../../transactions/services/transaction-service";
import { listWallets } from "../../wallets/services/wallet-service";
import { parseCsv } from "../utils/csv";
import { ImportError } from "./import-service";

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;

export type CsvFile = { header: string[]; rows: string[][] };

export function readCsv(text: string): CsvFile {
  // Excel workbooks and other binary files have these.
  if (text.includes("\u0000")) {
    throw new ImportError("This isn't a CSV file. Save the spreadsheet as CSV first.");
  }

  let parsed: string[][];
  try {
    parsed = parseCsv(text);
  } catch (reason) {
    throw new ImportError(reason instanceof Error ? reason.message : "Unreadable CSV.");
  }

  const [header, ...rows] = parsed;

  if (!header || !rows.length) throw new ImportError("This file has no rows to import.");
  if (rows.length > MAX_ROWS) {
    throw new ImportError(`Import up to ${MAX_ROWS} rows at a time. Split the file first.`);
  }

  return { header, rows };
}

/** Read once when the file is chosen. Removed categories are included. */
export async function loadRecords() {
  const options = { withRemoved: true };
  const [wallets, expense, income, expenseSubs, incomeSubs, existing] = await Promise.all([
    listWallets({ includeArchived: true }),
    listCategories("expense", undefined, options),
    listCategories("income", undefined, options),
    listSubcategories("expense"),
    listSubcategories("income"),
    listTransactions(),
  ]);

  return {
    wallets,
    categories: [...expense, ...income, ...expenseSubs, ...incomeSubs],
    existing,
  };
}

export type ImportRecords = Awaited<ReturnType<typeof loadRecords>>;
