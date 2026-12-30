import { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { FilterChip } from "@/components/ui/filter-chip";
import { Mascot } from "@/components/ui/mascot";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { OUTFIT_SLOTS, OUTFITS, type OutfitSlot } from "../data/outfits";
import { useOutfitStore, useWornOutfits } from "../outfit-store";

const GAP = 12;
const PADDING = 20;
const MAX_PREVIEW = 260;

/** Minto wearing what is chosen, over the outfits of one slot at a time. */
export function WardrobeView({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const [slot, setSlot] = useState<OutfitSlot>("head");
  const wearing = useOutfitStore((state) => state.wearing);
  const wear = useOutfitStore((state) => state.wear);
  const worn = useWornOutfits();

  // Three to a row.
  const tile = Math.floor((width - PADDING * 2 - GAP * 2) / 3);
  const choices = [
    { id: null, name: "None", outfits: [] },
    ...OUTFITS.filter((outfit) => outfit.slot === slot).map((outfit) => ({
      id: outfit.id,
      name: outfit.name,
      outfits: [outfit],
    })),
  ];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <View className="px-5">
        <ScreenHeader title="Wardrobe" onBack={onBack} />
      </View>

      {/* Stays in place while the outfits below scroll. */}
      <View className="mx-5 mt-4 items-center rounded-3xl bg-surface">
        <Mascot size={Math.min(width - PADDING * 4, MAX_PREVIEW)} outfits={worn} />
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: PADDING, paddingVertical: 16 }}
        >
          {OUTFIT_SLOTS.map((option) => (
            <FilterChip
              key={option.value}
              label={option.label}
              selected={option.value === slot}
              onPress={() => setSlot(option.value)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: GAP,
          paddingHorizontal: PADDING,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {choices.map((choice) => {
          const selected = (wearing[slot] ?? null) === choice.id;

          return (
            <PressableScale
              key={choice.id ?? `none-${slot}`}
              onPress={() => wear(slot, choice.id)}
              accessibilityRole="button"
              accessibilityLabel={choice.name}
              accessibilityState={{ selected }}
              className="items-center rounded-2xl bg-surface pb-2"
              style={{
                width: tile,
                borderWidth: 2,
                borderColor: selected ? colors.primaryText : "transparent",
              }}
            >
              <Mascot size={tile - 8} outfits={choice.outfits} still />
              <Text
                numberOfLines={1}
                className={`px-1 text-xs font-medium ${selected ? "text-primary-text" : "text-text-secondary"}`}
              >
                {choice.name}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}
