import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import type { ThemePreference } from "../../../theme/theme-provider";

export type AppearanceOption = {
  value: ThemePreference;
  label: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>["name"];
};

export const APPEARANCE_OPTIONS: AppearanceOption[] = [
  {
    value: "light",
    label: "Light",
    description: "Always use light appearance",
    icon: "sunny-outline",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Always use dark appearance",
    icon: "moon-outline",
  },
  {
    value: "system",
    label: "System",
    description: "Follow your device appearance",
    icon: "phone-portrait-outline",
  },
];
