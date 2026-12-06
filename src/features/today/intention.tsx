import { useState } from "react";
import { TextInput, View } from "react-native";
import { eq } from "drizzle-orm";
import { useSQLiteContext } from "../../database/provider";
import { database } from "../../database/client";
import { intentions } from "../../database/schema";
import { Card, Copy } from "../../components/ui";
import { PrimaryButton } from "../../components/feature-controls";
import { useTheme } from "../../theme/appearance";

export function IntentionEditor({
  day,
  onDone,
}: {
  day: string;
  onDone: () => void;
}) {
  const db = database(useSQLiteContext());
  const { colors } = useTheme();
  const [body, setBody] = useState(
    () =>
      db.select().from(intentions).where(eq(intentions.day, day)).get()?.body ??
      "",
  );
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  async function save() {
    if (saving) return;
    setSaving(true);
    setError(false);
    try {
      const text = body.trim();
      if (text)
        await db
          .insert(intentions)
          .values({ day, body: text })
          .onConflictDoUpdate({ target: intentions.day, set: { body: text } })
          .run();
      else await db.delete(intentions).where(eq(intentions.day, day)).run();
      onDone();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <Card>
      <Copy strong>What matters most today?</Copy>
      <TextInput
        accessibilityLabel="Daily intention"
        placeholder="Write your intention…"
        placeholderTextColor={colors.muted}
        value={body}
        onChangeText={setBody}
        maxLength={240}
        multiline
        className="min-h-32 rounded-2xl border p-4 text-base"
        style={{
          color: colors.ink,
          backgroundColor: colors.background,
          borderColor: colors.line,
          textAlignVertical: "top",
        }}
      />
      {error && (
        <View accessibilityRole="alert">
          <Copy>Couldn’t save your intention. Try again.</Copy>
        </View>
      )}
      <View className="items-end">
        <Copy size={12} muted>
          {body.length} / 240
        </Copy>
      </View>
      <PrimaryButton
        tone="violet"
        label={saving ? "Saving…" : "Save intention"}
        onPress={() => void save()}
      />
    </Card>
  );
}
