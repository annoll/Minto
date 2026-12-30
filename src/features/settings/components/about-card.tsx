import { useState } from "react";
import { Image, View } from "react-native";
import Constants from "expo-constants";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";

const MASCOT = require("../../../../assets/images/minto-about.webp");
const MASCOT_HEIGHT = 144;
/** How far Minto stands into the card. */
const OVERLAP = 32;

const NOTES = [
  {
    label: "Privacy",
    title: "Private by default",
    body: "Minto has no account and no server, and never sends your records anywhere. Your phone's own backup may still include app data.",
  },
  {
    label: "Trademarks",
    title: "Third-party trademarks",
    body: "Bank and e-wallet names and marks belong to their owners. Minto is not affiliated with, endorsed by or sponsored by any of them.",
  },
] as const;

/** Who Minto is, standing on a card, with the small print one tap away. */
export function AboutCard() {
  const [open, setOpen] = useState<(typeof NOTES)[number]>();
  // Kept after closing, so the sheet's text stays while it slides away.
  const [shown, setShown] = useState<(typeof NOTES)[number]>(NOTES[0]);
  const version = Constants.expoConfig?.version;

  return (
    <View className="items-center">
      <Image
        source={MASCOT}
        resizeMode="contain"
        accessibilityLabel="Minto, the mascot"
        // Above the card it stands on.
        style={{ height: MASCOT_HEIGHT, width: 124, marginBottom: -OVERLAP, zIndex: 1 }}
      />

      <View
        className="w-full items-center gap-3 rounded-3xl bg-surface px-4 pb-4"
        style={{ paddingTop: OVERLAP + 12 }}
      >
        <View className="items-center gap-1">
          <Text accessibilityRole="header" className="text-xl font-bold text-text-primary">
            Minto
          </Text>
          <Text className="text-center text-sm leading-5 text-text-secondary">
            Your pocket money buddy.{"\n"}Everything stays on your phone.
          </Text>
        </View>

        <View className="flex-row gap-2">
          {NOTES.map((note) => (
            <PressableScale
              key={note.label}
              onPress={() => {
                setShown(note);
                setOpen(note);
              }}
              accessibilityRole="button"
              accessibilityLabel={note.title}
              hitSlop={6}
              className="rounded-full bg-primary-subtle px-4 py-2"
            >
              <Text className="text-xs font-semibold text-primary-strong">{note.label}</Text>
            </PressableScale>
          ))}
        </View>

        <Text className="text-xs text-text-tertiary">
          Made by Annol Manggona{version ? ` · v${version}` : ""}
        </Text>
      </View>

      <BottomSheet visible={!!open} onClose={() => setOpen(undefined)}>
        <View className="gap-2 pb-2">
          <Text accessibilityRole="header" className="text-lg font-bold text-text-primary">
            {shown.title}
          </Text>
          <Text className="text-sm leading-6 text-text-secondary">{shown.body}</Text>
        </View>
      </BottomSheet>
    </View>
  );
}
