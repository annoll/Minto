import { z } from "zod";
import { WALLET_COLORS, WALLET_ICONS } from "../data/wallet-appearance";
import { parseMoneyToCentavos } from "./parse-money";

/** Credit is left out until the credit fields have their own UI. */
export const FORM_WALLET_TYPES = ["cash", "debit", "ewallet", "savings"] as const;

export type FormWalletType = (typeof FORM_WALLET_TYPES)[number];

const COLOR_VALUES = WALLET_COLORS.map((color) => color.value);
const ICON_VALUES: string[] = WALLET_ICONS.map((icon) => icon.value);

export const walletFormSchema = z.object({
  type: z.enum(FORM_WALLET_TYPES, { error: "Choose a wallet type." }),
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for this wallet.")
    .max(30, "Use 30 characters or fewer."),
  startingBalance: z.string().transform((value, ctx) => {
    const centavos = parseMoneyToCentavos(value);

    if (centavos === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount." });
      return z.NEVER;
    }

    return centavos;
  }),
  color: z.string().refine((value) => COLOR_VALUES.includes(value), {
    message: "Choose a color.",
  }),
  icon: z.string().refine((value) => ICON_VALUES.includes(value), {
    message: "Choose an icon.",
  }),
});

export type WalletFormValues = z.input<typeof walletFormSchema>;
export type WalletFormData = z.output<typeof walletFormSchema>;
export type WalletFormField = keyof WalletFormValues;
export type WalletFormErrors = Partial<Record<WalletFormField, string>>;

export type WalletFormResult =
  | { ok: true; data: WalletFormData }
  | { ok: false; errors: WalletFormErrors };

export function validateWalletForm(values: WalletFormValues): WalletFormResult {
  const result = walletFormSchema.safeParse(values);

  if (result.success) {
    return { ok: true, data: result.data };
  }

  const errors: WalletFormErrors = {};

  for (const issue of result.error.issues) {
    const field = issue.path[0] as WalletFormField | undefined;

    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return { ok: false, errors };
}
