import { DEFAULT_WALLET_COLOR, DEFAULT_WALLET_ICON } from "../data/wallet-appearance";
import { isWalletBrandKey } from "../data/wallet-brands";
import type { Wallet } from "../types";
import { centavosToInput } from "./centavos-to-input";
import type { WalletFormValues } from "./wallet-form-schema";

/** Turns a saved wallet back into what the form fields hold. */
export function getEditFormValues(wallet: Wallet): WalletFormValues {
  const brand = isWalletBrandKey(wallet.styleBrand) ? wallet.styleBrand : null;

  return {
    type: wallet.type,
    name: wallet.name,
    // Not shown or saved when editing.
    startingBalance: "",
    appearance: brand ? "logo" : "icon",
    // A logo wallet stores the brand's color, which isn't one of the choices.
    color: brand ? DEFAULT_WALLET_COLOR : (wallet.styleColor ?? DEFAULT_WALLET_COLOR),
    icon: wallet.styleIcon ?? DEFAULT_WALLET_ICON,
    brand,
    creditSubtype: wallet.creditSubtype,
    creditLimit: wallet.creditLimit === null ? "" : centavosToInput(wallet.creditLimit),
    billingDay: wallet.billingDay === null ? "" : String(wallet.billingDay),
    dueDay: wallet.dueDay === null ? "" : String(wallet.dueDay),
  };
}
