import { View } from "react-native";
import { WalletCardBackground } from "./wallet-card-background";
import { WalletCardDoodles } from "./wallet-card-doodles";
import { WalletCardFace } from "./wallet-card-face";

type WalletCardPreviewProps = {
  name: string;
  typeLabel: string;
  color: string;
  icon: string;
  /** When set, the brand logo is shown instead of the icon. */
  brand?: string | null;
};

/** A static look at the wallet card, so the choices show up as they are made. */
export function WalletCardPreview({
  name,
  typeLabel,
  color,
  icon,
  brand,
}: WalletCardPreviewProps) {
  return (
    <View
      accessible
      accessibilityLabel={`Preview: ${name.trim() || "Unnamed wallet"}, ${typeLabel}`}
      style={{
        width: 272,
        height: 170,
        borderRadius: 24,
        backgroundColor: color,
        // A tinted shadow under the card makes it look like it is floating.
        shadowColor: color,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.4,
        shadowRadius: 18,
        elevation: 14,
      }}
    >
      <View style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}>
        <WalletCardBackground color={color} />
        <WalletCardDoodles color={color} />
        <WalletCardFace
          name={name}
          typeLabel={typeLabel}
          color={color}
          icon={icon}
          brand={brand}
        />
      </View>
    </View>
  );
}
