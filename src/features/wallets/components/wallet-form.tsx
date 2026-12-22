import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  Card,
  Divider,
  Input,
  MoneyInput,
  Select,
  Text,
  type SelectOption,
} from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { WALLET_TYPE_ICONS, WALLET_TYPE_LABELS } from "@/features/wallets/data/wallet-types";
import { useWalletForm } from "@/features/wallets/hooks/use-wallet-form";
import type { Wallet } from "@/features/wallets/types";
import {
  FORM_WALLET_TYPES,
  type FormWalletType,
} from "@/features/wallets/utils/wallet-form-schema";
import { WalletAppearancePicker } from "./wallet-appearance-picker";
import { WalletBrandSuggestions } from "./wallet-brand-suggestions";
import { WalletCardPreview } from "./wallet-card-preview";
import { WalletCreditFields } from "./wallet-credit-fields";

const TYPE_OPTIONS: SelectOption<FormWalletType>[] = FORM_WALLET_TYPES.map((type) => ({
  value: type,
  label: WALLET_TYPE_LABELS[type],
  icon: WALLET_TYPE_ICONS[type],
}));

type WalletFormProps = {
  onClose: () => void;
  onSaved: () => void;
  /** Pass a saved wallet to edit it. */
  wallet?: Wallet;
};

export function WalletForm({ onClose, onSaved, wallet }: WalletFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const form = useWalletForm({ onSaved, wallet });
  const isEditing = wallet !== undefined;
  const { values, errors } = form;
  const isCredit = values.type === "credit";

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 12,
          paddingBottom: 24,
          gap: 24,
        }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-text-primary">
            {isEditing ? "Edit wallet" : "Add wallet"}
          </Text>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            className="h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons name="close" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Extra bottom space leaves room for the preview's shadow. */}
        <View className="items-center pb-6 pt-2">
          <WalletCardPreview
            name={values.name}
            typeLabel={WALLET_TYPE_LABELS[values.type]}
            color={form.preview.color}
            icon={values.icon}
            brand={form.preview.brand}
          />
        </View>

        <Card style={{ padding: 20, gap: 20 }}>
          <Select
            tone="background"
            label="Wallet type"
            value={values.type}
            options={TYPE_OPTIONS}
            onChange={form.setType}
            error={errors.type}
            disabled={isEditing}
            helperText={isEditing ? "The wallet type can't be changed." : undefined}
          />

          <View className="gap-3">
            <Input
              tone="background"
              label="Wallet name"
              value={values.name}
              onChangeText={form.setName}
              placeholder="e.g. GCash, Cash on hand"
              maxLength={30}
              autoCapitalize="words"
              returnKeyType="next"
              error={errors.name}
            />

            <WalletBrandSuggestions
              brands={form.brandSuggestions}
              onSelect={form.applyBrandSuggestion}
            />
          </View>

          {isCredit ? (
            <WalletCreditFields
              subtype={values.creditSubtype}
              limit={values.creditLimit}
              billingDay={values.billingDay}
              dueDay={values.dueDay}
              errors={errors}
              onSubtypeChange={form.setCreditSubtype}
              onLimitChange={form.setCreditLimit}
              onBillingDayChange={form.setBillingDay}
              onDueDayChange={form.setDueDay}
            />
          ) : null}

          {/* The starting balance is fixed once the wallet exists. */}
          {isEditing ? null : (
            <MoneyInput
              tone="background"
              label={isCredit ? "Amount owed" : "Starting balance"}
              value={values.startingBalance}
              onChangeText={form.setStartingBalance}
              placeholder="0.00"
              helperText={
                isCredit
                  ? "What you owe right now. You can't change this after the wallet is created."
                  : "You can't change this after the wallet is created."
              }
              error={errors.startingBalance}
            />
          )}

          <Divider />

          <WalletAppearancePicker
            appearance={values.appearance}
            onAppearanceChange={form.setAppearance}
            color={values.color}
            icon={values.icon}
            brand={values.brand}
            onColorChange={form.setColor}
            onIconChange={form.setIcon}
            onBrandChange={form.setBrand}
            brandError={errors.brand}
          />
        </Card>
      </ScrollView>

      {/* Outside the ScrollView, so the button stays at the bottom of the screen. */}
      <View className="gap-3 px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
        {form.saveError ? (
          <Text accessibilityRole="alert" className="text-sm text-expense">
            {form.saveError}
          </Text>
        ) : null}

        <Button
          title={isEditing ? "Save changes" : "Save wallet"}
          size="lg"
          loading={form.isSaving}
          onPress={form.submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
