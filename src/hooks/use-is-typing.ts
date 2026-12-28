import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/**
 * Whether a text field is being typed in with the phone keyboard, so a screen
 * with its own keypad can get it out of the way. Also pass the setter to the
 * field's focus and blur, to react before the keyboard is up.
 */
export function useIsTyping() {
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    // Focus alone misses a keyboard closed with the back button, or reopened
    // by tapping the still focused field.
    const shown = Keyboard.addListener("keyboardDidShow", () => setIsTyping(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      // Also takes the cursor out of the field, so only one place has it.
      Keyboard.dismiss();
      setIsTyping(false);
    });

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return [isTyping, setIsTyping] as const;
}
