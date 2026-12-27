import type { MascotOutfit } from "../../../components/ui/dress-mascot";

/** Where an outfit goes. Minto wears at most one per slot. */
export const OUTFIT_SLOTS = [
  { value: "head", label: "Head" },
  { value: "face", label: "Face" },
  { value: "neck", label: "Neck" },
  { value: "clothes", label: "Clothes" },
  { value: "feet", label: "Feet" },
] as const;

export type OutfitSlot = (typeof OUTFIT_SLOTS)[number]["value"];

export type Outfit = MascotOutfit & { slot: OutfitSlot; name: string };

/** Each file holds its own `id` and `parts`. */
export const OUTFITS: readonly Outfit[] = [
  { slot: "head", name: "Cap", ...require("../../../../assets/lottie/outfits/head/outfit-cap.json") },
  { slot: "head", name: "Detective hat", ...require("../../../../assets/lottie/outfits/head/outfit-detective-hat.json") },
  { slot: "head", name: "Explorer hat", ...require("../../../../assets/lottie/outfits/head/outfit-explorer-hat.json") },
  { slot: "head", name: "Santa hat", ...require("../../../../assets/lottie/outfits/head/outfit-santa-hat.json") },
  { slot: "head", name: "Witch hat", ...require("../../../../assets/lottie/outfits/head/outfit-witch-hat.json") },
  { slot: "face", name: "Glasses", ...require("../../../../assets/lottie/outfits/face/outfit-glasses.json") },
  { slot: "face", name: "Hero mask", ...require("../../../../assets/lottie/outfits/face/outfit-hero-mask.json") },
  { slot: "neck", name: "Scarf", ...require("../../../../assets/lottie/outfits/neck/outfit-scarf.json") },
  { slot: "neck", name: "Explorer scarf", ...require("../../../../assets/lottie/outfits/neck/outfit-explorer-scarf.json") },
  { slot: "neck", name: "Cape", ...require("../../../../assets/lottie/outfits/neck/outfit-cape.json") },
  { slot: "neck", name: "Hero cape", ...require("../../../../assets/lottie/outfits/neck/outfit-hero-cape.json") },
  { slot: "clothes", name: "T-shirt", ...require("../../../../assets/lottie/outfits/clothes/outfit-tshirt.json") },
  { slot: "clothes", name: "Hoodie", ...require("../../../../assets/lottie/outfits/clothes/outfit-hoodie.json") },
  { slot: "clothes", name: "Barong", ...require("../../../../assets/lottie/outfits/clothes/outfit-barong.json") },
  { slot: "clothes", name: "School uniform", ...require("../../../../assets/lottie/outfits/clothes/outfit-school-uniform.json") },
  { slot: "clothes", name: "Pajama", ...require("../../../../assets/lottie/outfits/clothes/outfit-pajama.json") },
  { slot: "clothes", name: "Hero suit", ...require("../../../../assets/lottie/outfits/clothes/outfit-hero-suit.json") },
  { slot: "feet", name: "Rain boots", ...require("../../../../assets/lottie/outfits/feet/outfit-rain-boots.json") },
];
