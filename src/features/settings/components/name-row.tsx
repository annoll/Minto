import { useState } from "react";
import { Keyboard, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useNameStore } from "@/features/profile/name-store";
import { ExpandableRow } from "./expandable-row";

const MAX_LENGTH = 20;

/** The input and Save button. Built when the row first opens. */
function NameForm() {
  const name = useNameStore((state) => state.name);
  const setName = useNameStore((state) => state.setName);
  const toast = useToast();
  const [draft, setDraft] = useState(name);

  function save() {
    setName(draft);
    setDraft(draft.trim());
    Keyboard.dismiss();
    toast.success({ title: draft.trim() ? "Name saved" : "Name removed" });
  }

  return (
    <View className="gap-2">
      <Input
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={save}
        placeholder="Your name or nickname"
        accessibilityLabel="Your name"
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={MAX_LENGTH}
        returnKeyType="done"
        tone="background"
      />
      <Button title="Save" onPress={save} />
    </View>
  );
}

export function NameRow() {
  const name = useNameStore((state) => state.name);

  return (
    <ExpandableRow
      label="Your name"
      description={name || "Shown in the Home greeting"}
      icon="person-outline"
    >
      <NameForm />
    </ExpandableRow>
  );
}
