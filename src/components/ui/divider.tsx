import { View, type ViewProps } from "react-native";

type DividerProps = ViewProps;

/** A thin horizontal line for separating groups inside a card or list. */
export function Divider({ className, ...props }: DividerProps) {
  return (
    <View
      {...props}
      accessible={false}
      className={["h-px self-stretch bg-border", className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
