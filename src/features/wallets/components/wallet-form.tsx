import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  Card,
  Divider,
  Input,
  MoneyInput,
  Select,
  type SelectOption,
} from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { WALLET_TYPE_LABELS } from "@/features/wallets/data/wallet-types";
import { getWalletBrand } from "@/features/wallets/data/wallet-brands";
import {
  DEFAULT_WALLET_COLOR,
  DEFAULT_WALLET_ICON,
} from "@/features/wallets/data/wallet-appearance";
import { createWallet } from "@/features/wallets/services/wallet-service";
import { createWalletId } from "@/features/wallets/utils/create-wallet-id";
import {
  FORM_WALLET_TYPES,
  validateWalletForm,
  type FormAppearance,
  type FormWalletType,
  type WalletFormErrors,
} from "@/features/wallets/utils/wallet-form-schema";
import { WalletAppearancePicker } from "./wallet-appearance-picker";
import { WalletCardPreview } from "./wallet-card-preview";

const TYPE_OPTIONS: SelectOption<FormWalletType>[] = FORM_WALLET_TYPES.map(
  (type) => ({ value: type, label: WALLET_TYPE_LABELS[type] }),
);

type WalletFormProps = {
  onClose: () => void;
  onSaved: () => void;
};

export function WalletForm({ onClose, onSaved }: WalletFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [type, setType] = useState<FormWalletType>("ewallet");
  const [name, setName] = useState("");
  const [startingBalance, setStartingBalance] = useState("");
  const [color, setColor] = useState(DEFAULT_WALLET_COLOR);
  const [icon, setIcon] = useState<string>(DEFAULT_WALLET_ICON);
  const [appearance, setAppearance] = useState<FormAppearance>("icon");
  const [brand, setBrand] = useState<string | null>(null);

  const [errors, setErrors] = useState<WalletFormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // In logo mode the card takes the brand's color.
  const previewBrand = appearance === "logo" ? getWalletBrand(brand) : undefined;
  const previewColor = previewBrand ? previewBrand.color : color;

  async function handleSave() {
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
      });

      onSaved();
    } catch {
      setSaveError("Couldn't save this wallet. Please try again.");
      setIsSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View
        className="flex-row items-center justify-between px-5 pb-3"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Text className="text-xl font-bold text-text-primary">Add wallet</Text>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="h-11 w-11 items-center justify-center rounded-full bg-surface"
        >
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 24,
          gap: 24,
        }}
      >
        {/* Extra bottom space leaves room for the preview's shadow. */}
        <View className="items-center pb-6 pt-2">
          <WalletCardPreview
            name={name}
            typeLabel={WALLET_TYPE_LABELS[type]}
            color={previewColor}
            icon={icon}
            brand={previewBrand?.value ?? null}
          />
        </View>

        <Card style={{ padding: 20, gap: 20 }}>
          <Select
            tone="background"
            label="Wallet type"
            value={type}
            options={TYPE_OPTIONS}
            onChange={setType}
            error={errors.type}
          />

          <Input
            tone="background"
            label="Wallet name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="e.g. GCash, Cash on hand"
            maxLength={30}
            autoCapitalize="words"
            returnKeyType="next"
            error={errors.name}
          />

          <MoneyInput
            tone="background"
            label="Starting balance"
            value={startingBalance}
            onChangeText={(value) => {
              setStartingBalance(value);
              if (errors.startingBalance) {
                setErrors((current) => ({ ...current, startingBalance: undefined }));
              }
            }}
            placeholder="0.00"
            helperText="You can't change this after the wallet is created."
            error={errors.startingBalance}
          />

          <Divider />

          <WalletAppearancePicker
            appearance={appearance}
            onAppearanceChange={(next) => {
              setAppearance(next);
              setErrors((current) => ({ ...current, brand: undefined }));
            }}
            color={color}
            icon={icon}
            brand={brand}
            onColorChange={setColor}
            onIconChange={setIcon}
            onBrandChange={(next) => {
              setBrand(next);
              setErrors((current) => ({ ...current, brand: undefined }));
            }}
            brandError={errors.brand}
          />
        </Card>
      </ScrollView>

      {/* Outside the ScrollView, so the button stays at the bottom of the screen. */}
      <View
        className="gap-3 px-5 pt-3"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        {saveError ? (
          <Text accessibilityRole="alert" className="text-sm text-expense">
            {saveError}
          </Text>
        ) : null}

        <Button
          title="Save wallet"
          size="lg"
          loading={isSaving}
          onPress={handleSave}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
