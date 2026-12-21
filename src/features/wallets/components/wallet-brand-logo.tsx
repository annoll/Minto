import { Image } from "react-native";
import { WALLET_BRAND_IMAGES } from "@/features/wallets/data/wallet-brand-images";
import { isWalletBrandKey } from "@/features/wallets/data/wallet-brands";

type WalletBrandLogoProps = {
  brand: string;
  size: number;
  radius?: number;
};

/** A brand's logo as a rounded square. Renders nothing for an unknown brand. */
export function WalletBrandLogo({ brand, size, radius = size * 0.25 }: WalletBrandLogoProps) {
  if (!isWalletBrandKey(brand)) return null;

  return (
    <Image
      source={WALLET_BRAND_IMAGES[brand]}
      accessibilityIgnoresInvertColors
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
}
