import { View } from "react-native";
import { Text } from "./text";
import { Button } from "./button";

type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="items-center justify-center px-6 py-10">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-primary-subtle">
        <Text className="text-2xl text-primary">✳</Text>
      </View>

      <Text className="text-center text-lg font-semibold text-text-primary">
        {title}
      </Text>

      {description ? (
        <Text className="mt-2 max-w-xs text-center text-sm leading-5 text-text-secondary">
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <View className="mt-5">
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
