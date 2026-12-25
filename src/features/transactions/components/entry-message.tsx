import { Text } from "@/components/ui/text";

/** What is wrong with the typed amount (`error`), or worth knowing. */
export function EntryMessage({ error, warning }: { error?: string; warning?: string }) {
  if (!error && !warning) return null;

  return (
    <Text
      accessibilityLiveRegion="polite"
      className={[
        "px-8 text-center text-sm",
        error ? "text-expense" : "text-text-secondary",
      ].join(" ")}
    >
      {error ?? warning}
    </Text>
  );
}
