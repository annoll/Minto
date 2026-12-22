import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import type { WalletBrand } from "@/features/wallets/data/wallet-brands";
import { WalletBrandLogo } from "./wallet-brand-logo";

type WalletBrandSuggestionsProps = {
  brands: WalletBrand[];
  onSelect: (brand: WalletBrand) => void;
};

/** Quick logo shortcuts under the name field. Renders nothing when empty. */
export function WalletBrandSuggestions({ brands, onSelect }: WalletBrandSuggestionsProps) {
  if (brands.length === 0) return null;

  return (
    <View className="flex-row flex-wrap gap-2">
      {brands.map((brand) => (
        <Pressable
          key={brand.value}
          onPress={() => onSelect(brand)}
          accessibilityRole="button"
          accessibilityLabel={`Use ${brand.label} logo`}
          className="h-10 flex-row items-center gap-2 rounded-full border border-border bg-background pl-2 pr-3.5 active:opacity-70"
        >
          <WalletBrandLogo brand={brand.value} size={24} radius={12} />
          <Text className="text-sm font-medium text-text-primary">{brand.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
