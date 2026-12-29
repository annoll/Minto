import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { SaveTarget } from "../hooks/use-save-file";

type SaveButtonsProps = {
  busy: SaveTarget | null;
  disabled?: boolean;
  onPress: (target: SaveTarget) => void;
};

export function SaveButtons({ busy, disabled = false, onPress }: SaveButtonsProps) {
  return (
    <View className="gap-2">
      <Button
        title="Save to a folder"
        icon="folder-outline"
        size="lg"
        className="rounded-2xl"
        loading={busy === "folder"}
        disabled={disabled || busy !== null}
        onPress={() => onPress("folder")}
      />
      <Button
        title="Share"
        icon="share-outline"
        variant="outline"
        size="lg"
        className="rounded-2xl"
        loading={busy === "share"}
        disabled={disabled || busy !== null}
        onPress={() => onPress("share")}
      />
      <Text className="text-center text-xs text-text-tertiary">
        Android may not allow the Downloads folder itself. Pick or make a folder in
        Documents.
      </Text>
    </View>
  );
}
