import { wallets } from "../../../db/schema";

export type WalletType = (typeof wallets.type.enumValues)[number];
export type CreditSubtype = (typeof wallets.creditSubtype.enumValues)[number];

export const WALLET_TYPES = wallets.type.enumValues;
export const CREDIT_SUBTYPES = wallets.creditSubtype.enumValues;

export type WalletInput = {
  id: string;
  name: string;
  type: WalletType;
  /** Integer centavos. */
  startingBalance: number;
  styleColor?: string | null;
  styleIcon?: string | null;
  styleBrand?: string | null;
  creditSubtype?: CreditSubtype | null;
  /** Integer centavos. */
  creditLimit?: number | null;
  billingDay?: number | null;
  dueDay?: number | null;
};

export type ValidatedWalletInput = {
  id: string;
  name: string;
  type: WalletType;
  startingBalance: number;
  styleColor: string | null;
  styleIcon: string | null;
  styleBrand: string | null;
  creditSubtype: CreditSubtype | null;
  creditLimit: number | null;
  billingDay: number | null;
  dueDay: number | null;
};

function assertDayOfMonth(label: string, value: number | null) {
  if (value === null) return;

  if (!Number.isInteger(value) || value < 1 || value > 31) {
    throw new Error(`${label} must be a whole number from 1 to 31.`);
  }
}

/**
 * Validates and normalizes wallet input. The credit rules mirror the
 * check constraints in `db/schema/wallets.ts`, so bad input fails here with
 * a readable message instead of as a raw database error.
 */
export function validateWalletInput(input: WalletInput): ValidatedWalletInput {
  const id = input.id.trim();
  if (!id) {
    throw new Error("Wallet id is required.");
  }

  const name = input.name.trim();
  if (!name) {
    throw new Error("Wallet name is required.");
  }

  if (!WALLET_TYPES.includes(input.type)) {
    throw new Error("Invalid wallet type.");
  }

  if (!Number.isSafeInteger(input.startingBalance)) {
    throw new Error("Starting balance must be an integer in centavos.");
  }

  const creditSubtype = input.creditSubtype ?? null;
  const creditLimit = input.creditLimit ?? null;
  const billingDay = input.billingDay ?? null;
  const dueDay = input.dueDay ?? null;

  if (input.type === "credit") {
    if (creditSubtype === null) {
      throw new Error("Credit wallets need a subtype.");
    }

    if (!CREDIT_SUBTYPES.includes(creditSubtype)) {
      throw new Error("Invalid credit subtype.");
    }

    if (
      creditLimit !== null &&
      (!Number.isSafeInteger(creditLimit) || creditLimit <= 0)
    ) {
      throw new Error("Credit limit must be a positive integer in centavos.");
    }

    assertDayOfMonth("Billing day", billingDay);
    assertDayOfMonth("Due day", dueDay);
  } else if (
    creditSubtype !== null ||
    creditLimit !== null ||
    billingDay !== null ||
    dueDay !== null
  ) {
    throw new Error("Only credit wallets can have credit details.");
  }

  return {
    id,
    name,
    type: input.type,
    startingBalance: input.startingBalance,
    styleColor: input.styleColor ?? null,
    styleIcon: input.styleIcon ?? null,
    styleBrand: input.styleBrand ?? null,
    creditSubtype,
    creditLimit,
    billingDay,
    dueDay,
  };
}
