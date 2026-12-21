import { z } from "zod";
import { WALLET_COLORS, WALLET_ICONS } from "../data/wallet-appearance";
import { getWalletBrand, isWalletBrandKey } from "../data/wallet-brands";
import { parseMoneyToCentavos } from "./parse-money";

/** Credit is left out until the credit fields have their own UI. */
export const FORM_WALLET_TYPES = ["cash", "debit", "ewallet", "savings"] as const;

export type FormWalletType = (typeof FORM_WALLET_TYPES)[number];

export const FORM_APPEARANCES = ["icon", "logo"] as const;

export type FormAppearance = (typeof FORM_APPEARANCES)[number];

const COLOR_VALUES = WALLET_COLORS.map((color) => color.value);
const ICON_VALUES: string[] = WALLET_ICONS.map((icon) => icon.value);

export const walletFormSchema = z
  .object({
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
    appearance: z.enum(FORM_APPEARANCES),
    color: z.string(),
    icon: z.string(),
    brand: z.string().nullable(),
  })
  .superRefine((values, ctx) => {
    if (values.appearance === "logo") {
      if (!isWalletBrandKey(values.brand)) {
        ctx.addIssue({ code: "custom", path: ["brand"], message: "Choose a logo." });
      }

      return;
    }

    if (!COLOR_VALUES.includes(values.color)) {
      ctx.addIssue({ code: "custom", path: ["color"], message: "Choose a color." });
    }

    if (!ICON_VALUES.includes(values.icon)) {
      ctx.addIssue({ code: "custom", path: ["icon"], message: "Choose an icon." });
    }
  })
  // A logo wallet uses the brand's own card color and has no icon.
  .transform((values) => {
    const brand =
      values.appearance === "logo" ? getWalletBrand(values.brand) : undefined;

    return {
      type: values.type,
      name: values.name,
      startingBalance: values.startingBalance,
      color: brand ? brand.color : values.color,
      icon: brand ? null : values.icon,
      brand: brand ? brand.value : null,
    };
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
