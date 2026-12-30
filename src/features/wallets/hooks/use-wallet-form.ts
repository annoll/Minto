import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import {
  DEFAULT_WALLET_COLOR,
  DEFAULT_WALLET_ICON,
  getWalletIconName,
} from "@/features/wallets/data/wallet-appearance";
import {
  getWalletBrand,
  matchWalletBrands,
  normalizeBrandText,
  type WalletBrand,
} from "@/features/wallets/data/wallet-brands";
import { createWallet, updateWallet } from "@/features/wallets/services/wallet-service";
import type { Wallet } from "@/features/wallets/types";
import { createWalletId } from "@/features/wallets/utils/create-wallet-id";
import { useWalletSelection } from "@/features/wallets/wallet-selection-store";
import { getEditFormValues } from "@/features/wallets/utils/edit-form-values";
import {
  validateWalletForm,
  type FormAppearance,
  type FormCreditSubtype,
  type FormWalletType,
  type WalletFormErrors,
} from "@/features/wallets/utils/wallet-form-schema";

type UseWalletFormOptions = {
  onSaved: () => void;
  /** Pass a saved wallet to edit it instead of creating one. */
  wallet?: Wallet;
};

/**
 * State and submit logic for the add and edit wallet form. The form component only
 * renders; everything it needs to read or change comes from here.
 */
export function useWalletForm({ onSaved, wallet }: UseWalletFormOptions) {
  const toast = useToast();
  // Read once: after this the fields belong to the user.
  const [initial] = useState(() => (wallet ? getEditFormValues(wallet) : null));

  const [type, setType] = useState<FormWalletType>(initial?.type ?? "ewallet");
  const [name, setNameState] = useState(initial?.name ?? "");
  const [startingBalance, setStartingBalanceState] = useState("");
  const [appearance, setAppearanceState] = useState<FormAppearance>(
    initial?.appearance ?? "icon",
  );
  const [color, setColor] = useState(initial?.color ?? DEFAULT_WALLET_COLOR);
  const [icon, setIcon] = useState<string>(
    initial ? getWalletIconName(initial.icon) : DEFAULT_WALLET_ICON,
  );
  const [brand, setBrandState] = useState<string | null>(initial?.brand ?? null);
  const [creditSubtype, setCreditSubtypeState] = useState<FormCreditSubtype | null>(
    initial?.creditSubtype ?? "credit_card",
  );
  const [creditLimit, setCreditLimitState] = useState(initial?.creditLimit ?? "");
  const [billingDay, setBillingDayState] = useState(initial?.billingDay ?? "");
  const [dueDay, setDueDayState] = useState(initial?.dueDay ?? "");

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
      // Everything that can also be changed later.
      const details = {
        name: result.data.name,
        styleColor: result.data.color,
        styleIcon: result.data.icon,
        styleBrand: result.data.brand,
        creditSubtype: result.data.creditSubtype,
        creditLimit: result.data.creditLimit,
        billingDay: result.data.billingDay,
        dueDay: result.data.dueDay,
      };

      if (wallet) {
        await updateWallet(wallet.id, details);
      } else {
        const id = createWalletId();

        await createWallet({
          ...details,
          id,
          type: result.data.type,
          startingBalance: result.data.startingBalance,
        });
        useWalletSelection.getState().show(id);
      }

      toast.success({
        title: wallet ? "Changes saved" : "Wallet added",
        description: details.name,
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
