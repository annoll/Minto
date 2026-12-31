import { Image, View } from "react-native";
import Constants from "expo-constants";
import { Text } from "@/components/ui/text";

const MASCOT = require("../../../../assets/images/minto-about.webp");
const MASCOT_HEIGHT = 144;
/** How far Minto stands into the card. */
const OVERLAP = 32;

const NOTES = [
  {
    title: "Privacy",
    body: "Minto has no account and no server, and never sends your records anywhere. Your phone's own backup may still include app data.",
  },
  {
    title: "Trademarks",
    body: "Bank and e-wallet names and marks belong to their owners. Minto is not affiliated with, endorsed by or sponsored by any of them.",
  },
] as const;

/** Who Minto is, standing on a card, with the small print in view. */
export function AboutCard() {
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

        <View className="w-full gap-2">
          {NOTES.map((note) => (
            <View key={note.title} className="gap-1 rounded-2xl bg-surface-secondary px-3 py-3">
              <Text accessibilityRole="header" className="text-sm font-semibold text-text-primary">
                {note.title}
              </Text>
              <Text className="text-xs leading-5 text-text-secondary">{note.body}</Text>
            </View>
          ))}
        </View>

        <Text className="text-xs text-text-tertiary">
          Made by Annol Manggona{version ? ` · v${version}` : ""}
        </Text>
      </View>
    </View>
  );
}
