import type { ImageSourcePropType } from "react-native";
import type { WalletBrandKey } from "./wallet-brands";

/** Logo files in `assets/images/wallet/`, one per brand in `wallet-brands.ts`. */
export const WALLET_BRAND_IMAGES: Record<WalletBrandKey, ImageSourcePropType> = {
  atome: require("../../../../assets/images/wallet/Atome.webp"),
  bdo: require("../../../../assets/images/wallet/BDO.webp"),
  bpi: require("../../../../assets/images/wallet/BPI.webp"),
  billease: require("../../../../assets/images/wallet/BillEase.webp"),
  cimb: require("../../../../assets/images/wallet/CIMB.webp"),
  gcash: require("../../../../assets/images/wallet/Gcash.webp"),
  gotyme: require("../../../../assets/images/wallet/GoTyme.webp"),
  grabpay: require("../../../../assets/images/wallet/GrabPay.webp"),
  maribank: require("../../../../assets/images/wallet/MariBank.webp"),
  maya: require("../../../../assets/images/wallet/Maya.webp"),
  metrobank: require("../../../../assets/images/wallet/MetroBank.webp"),
  revolut: require("../../../../assets/images/wallet/Revolut.webp"),
  securitybank: require("../../../../assets/images/wallet/SecurityBank.webp"),
  shopeepay: require("../../../../assets/images/wallet/ShopeePay.webp"),
  uniondigital: require("../../../../assets/images/wallet/UnionDigital.webp"),
};
