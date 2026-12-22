import { useState } from "react";
import {
  DEFAULT_WALLET_COLOR,
  DEFAULT_WALLET_ICON,
} from "@/features/wallets/data/wallet-appearance";
import {
  getWalletBrand,
  matchWalletBrands,
  normalizeBrandText,
  type WalletBrand,
} from "@/features/wallets/data/wallet-brands";
import { createWallet } from "@/features/wallets/services/wallet-service";
import { createWalletId } from "@/features/wallets/utils/create-wallet-id";
import {
  validateWalletForm,
  type FormAppearance,
  type FormCreditSubtype,
  type FormWalletType,
  type WalletFormErrors,
} from "@/features/wallets/utils/wallet-form-schema";

type UseWalletFormOptions = {
  onSaved: () => void;
};

/**
 * State and submit logic for the add wallet form. The form component only
 * renders; everything it needs to read or change comes from here.
 */
export function useWalletForm({ onSaved }: UseWalletFormOptions) {
  const [type, setType] = useState<FormWalletType>("ewallet");
  const [name, setNameState] = useState("");
  const [startingBalance, setStartingBalanceState] = useState("");
  const [appearance, setAppearanceState] = useState<FormAppearance>("icon");
  const [color, setColor] = useState(DEFAULT_WALLET_COLOR);
  const [icon, setIcon] = useState<string>(DEFAULT_WALLET_ICON);
  const [brand, setBrandState] = useState<string | null>(null);
  const [creditSubtype, setCreditSubtypeState] = useState<FormCreditSubtype | null>(
    "credit_card",
  );
  const [creditLimit, setCreditLimitState] = useState("");
  const [billingDay, setBillingDayState] = useState("");
  const [dueDay, setDueDayState] = useState("");

  const [errors, setErrors] = useState<WalletFormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function clearError(field: keyof WalletFormErrors) {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  // In logo mode the card takes the brand's color.
  const selectedBrand = appearance === "logo" ? getWalletBrand(brand) : undefined;
  const previewColor = selectedBrand ? selectedBrand.color : color;
  const previewBrandKey = selectedBrand ? selectedBrand.value : null;

  // Brand shortcuts shown while typing the name. Hidden once the name already
  // is the selected brand, so the chip doesn't suggest what is already chosen.
  const nameIsSelectedBrand =
    selectedBrand !== undefined && normalizeBrandText(name) === normalizeBrandText(selectedBrand.label);
  const brandSuggestions: WalletBrand[] = nameIsSelectedBrand
    ? []
    : matchWalletBrands(name);

  function setName(value: string) {
    setNameState(value);
    clearError("name");
  }

  function setStartingBalance(value: string) {
    setStartingBalanceState(value);
    clearError("startingBalance");
  }

  function setCreditSubtype(next: FormCreditSubtype) {
    setCreditSubtypeState(next);
    clearError("creditSubtype");
  }

  function setCreditLimit(value: string) {
    setCreditLimitState(value);
    clearError("creditLimit");
  }

  // Days are at most two digits, so anything else is dropped as it's typed.
  function setBillingDay(value: string) {
    setBillingDayState(value.replace(/\D/g, "").slice(0, 2));
    clearError("billingDay");
  }

  function setDueDay(value: string) {
    setDueDayState(value.replace(/\D/g, "").slice(0, 2));
    clearError("dueDay");
  }

  function setAppearance(next: FormAppearance) {
    setAppearanceState(next);
    clearError("brand");
  }

  function setBrand(next: string) {
    setBrandState(next);
    clearError("brand");
  }

  /** Picks a brand from the name suggestions: logo mode, brand, and its name. */
  function applyBrandSuggestion(next: WalletBrand) {
    setAppearanceState("logo");
    setBrandState(next.value);
    setNameState(next.label);
    clearError("name");
    clearError("brand");
  }

  async function submit() {
    if (isSaving) return;

    setSaveError(null);

    const result = validateWalletForm({
      type,
      name,
      startingBalance,
      appearance,
      color,
      icon,
      brand,
      creditSubtype,
      creditLimit,
      billingDay,
      dueDay,
    });

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    try {
      await createWallet({
        id: createWalletId(),
        name: result.data.name,
        type: result.data.type,
        startingBalance: result.data.startingBalance,
        styleColor: result.data.color,
        styleIcon: result.data.icon,
        styleBrand: result.data.brand,
        creditSubtype: result.data.creditSubtype,
        creditLimit: result.data.creditLimit,
        billingDay: result.data.billingDay,
        dueDay: result.data.dueDay,
      });

      onSaved();
    } catch {
      setSaveError("Couldn't save this wallet. Please try again.");
      setIsSaving(false);
    }
  }

  return {
    values: {
      type,
      name,
      startingBalance,
      appearance,
      color,
      icon,
      brand,
      creditSubtype,
      creditLimit,
      billingDay,
      dueDay,
    },
    preview: { color: previewColor, brand: previewBrandKey },
    brandSuggestions,
    errors,
    saveError,
    isSaving,
    setType,
    setName,
    setStartingBalance,
    setAppearance,
    setColor,
    setIcon,
    setBrand,
    setCreditSubtype,
    setCreditLimit,
    setBillingDay,
    setDueDay,
    applyBrandSuggestion,
    submit,
  };
}
