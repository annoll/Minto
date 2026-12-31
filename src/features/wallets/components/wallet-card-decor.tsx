import { memo } from "react";
import { View, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getReadableTextColor } from "../utils/readable-text-color";

const FILL: ViewStyle = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 };
const CHIP_LINE = "rgba(96, 66, 8, 0.45)";

/**
 * What makes the card look like a card: soft shapes, a chip and a thick bottom
 * edge. Each piece has a fixed size and holds on to a corner, so a growing card
 * moves them apart instead of stretching them.
 */
export const WalletCardDecor = memo(function WalletCardDecor({ color }: { color: string }) {
  const ink = getReadableTextColor(color);
  const shape: ViewStyle = { position: "absolute", backgroundColor: ink, opacity: 0.12 };

  return (
    <View pointerEvents="none" style={FILL}>
      <View style={[shape, { width: 112, height: 112, borderRadius: 56, top: -36, right: -18 }]} />
      <View
        style={[
          shape,
          { width: 72, height: 72, borderRadius: 20, top: -22, right: 96, transform: [{ rotate: "24deg" }] },
        ]}
      />
      <View style={[shape, { width: 128, height: 128, borderRadius: 64, bottom: -52, left: -24 }]} />

      <View
        style={{
          position: "absolute",
          right: 16,
          bottom: 20,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Ionicons
          name="wifi"
          size={18}
          color={ink}
          style={{ opacity: 0.85, transform: [{ rotate: "90deg" }] }}
        />
        <View
          style={{
            width: 36,
            height: 27,
            borderRadius: 6,
            overflow: "hidden",
            backgroundColor: "#E7C66B",
          }}
        >
          {[9, 18].map((top) => (
            <View key={top} style={{ position: "absolute", left: 0, right: 0, top, height: 1, backgroundColor: CHIP_LINE }} />
          ))}
          {[12, 24].map((left) => (
            <View key={left} style={{ position: "absolute", top: 0, bottom: 0, left, width: 1, backgroundColor: CHIP_LINE }} />
          ))}
        </View>
      </View>

      {/* The edge of the card, seen from a little above. */}
      <View
        style={[
          FILL,
          {
            borderRadius: 24,
            borderTopWidth: 1,
            borderTopColor: "rgba(255, 255, 255, 0.35)",
            borderBottomWidth: 5,
            borderBottomColor: "rgba(0, 0, 0, 0.28)",
          },
        ]}
      />
    </View>
  );
});
