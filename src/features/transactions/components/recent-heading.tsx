import { Text } from "@/components/ui/text";

/** The title above a wallet's transactions. */
export function RecentHeading() {
  return (
    <Text accessibilityRole="header" className="px-5 text-lg font-bold text-text-primary">
      Recent
    </Text>
  );
}
