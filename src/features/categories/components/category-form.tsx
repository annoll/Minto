import type { ComponentProps } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import type { EntryType } from "@/features/transactions/types";
import { useTheme } from "@/theme/theme-provider";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../data/category-appearance";
import { useCategoryForm } from "../hooks/use-category-form";
import { CATEGORY_NAME_LIMIT } from "../services/category-service";

const TYPES = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
] as const;

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

type IoniconName = ComponentProps<typeof Ionicons>["name"];

type CategoryFormProps = {
  /** Left out for a new category. */
  categoryId?: string;
  /** What a new category starts as. */
  initialType?: EntryType;
  onClose: () => void;
};

/** Adds a category of your own, or changes or deletes one. */
export function CategoryForm({
  categoryId,
  initialType = "expense",
  onClose,
}: CategoryFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const form = useCategoryForm(categoryId, initialType, onClose);

  const header = (
    <View className="flex-row items-center gap-3 px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-lg font-bold text-text-primary"
      >
        {categoryId ? "Edit category" : "New category"}
      </Text>
      {categoryId && form.isReady ? (
        <IconButton
          icon="trash"
          label="Delete category"
          tone="danger"
          disabled={form.isSaving}
          onPress={form.confirmRemove}
        />
      ) : (
        // Keeps the title centered.
        <View className="w-11" />
      )}
    </View>
  );

  if (!form.isReady) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
        {header}
        {form.error ? (
          <EmptyState title="Couldn't load your category" description={form.error} />
        ) : form.category === null ? (
          <EmptyState title="Category not found" description="It may have been deleted." />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ paddingTop: insets.top + 12 }}
    >
      {header}

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center">
          <View
            className="h-20 w-20 items-center justify-center rounded-3xl"
            style={{ backgroundColor: `${form.color}26` }}
          >
            <Ionicons name={form.icon as IoniconName} size={40} color={form.color} />
          </View>
        </View>

        {/* The type is fixed once it exists, as transactions depend on it. */}
        {categoryId ? null : (
          <SegmentedControl
            accessibilityLabel="Category type"
            options={TYPES}
            value={form.type}
            onChange={(type) => form.change({ type })}
          />
        )}

        <Input
          label="Name"
          value={form.name}
          onChangeText={(name) => form.change({ name })}
          placeholder="e.g. Pets"
          maxLength={CATEGORY_NAME_LIMIT}
          autoCapitalize="words"
          returnKeyType="done"
        />

        <View className="gap-2">
          <Text className={LABEL_CLASS}>Color</Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap">
            {CATEGORY_COLORS.map((option) => {
              const selected = option.color === form.color;

              return (
                <PressableScale
                  key={option.color}
                  onPress={() => form.change({ color: option.color })}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected }}
                  className="h-12 items-center justify-center"
                  // Six to a row.
                  style={{ width: "16.66%" }}
                >
                  <View
                    className="h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: option.color }}
                  >
                    {selected ? (
                      <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                    ) : null}
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View className="gap-2">
          <Text className={LABEL_CLASS}>Icon</Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap">
            {CATEGORY_ICONS.map((option) => {
              const selected = option.icon === form.icon;

              return (
                <PressableScale
                  key={option.icon}
                  onPress={() => form.change({ icon: option.icon })}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected }}
                  className="h-12 items-center justify-center"
                  style={{ width: "16.66%" }}
                >
                  {/* Always has a color and radius: adding one later loses the corners. */}
                  <View
                    className="h-11 w-11 items-center justify-center"
                    style={{
                      borderRadius: 16,
                      backgroundColor: selected ? colors.primarySubtle : "transparent",
                    }}
                  >
                    <Ionicons
                      name={option.icon}
                      size={24}
                      color={selected ? colors.primary : colors.textSecondary}
                    />
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Outside the ScrollView, so the button stays at the bottom of the screen. */}
      <View className="gap-3 px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
        <EntryMessage error={form.error} />
        <Button
          title={categoryId ? "Save changes" : "Save category"}
          size="lg"
          className="rounded-2xl"
          disabled={!form.canSubmit}
          loading={form.isSaving}
          onPress={form.submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
