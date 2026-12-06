import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import {
  Check,
  ChevronLeft,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react-native";
import { Card, Copy, Page } from "../../components/ui";
import { IconTile } from "../../components/feature-controls";
import { type Appearance, useTheme } from "../../theme/appearance";

const options = [
  { label: "System", value: "system", Icon: Monitor },
  { label: "Light", value: "light", Icon: Sun },
  { label: "Dark", value: "dark", Icon: Moon },
] as const;

const descriptions: Record<Appearance, string> = {
  system: "Follows your iPhone’s appearance.",
  light: "Always uses the light theme.",
  dark: "Always uses the dark theme.",
};

export function Settings() {
  const { appearance, colors, dark, save } = useTheme();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const violet = dark ? "#C9B5FF" : "#6849A8";

  async function choose(value: Appearance) {
    if (saving || value === appearance) return;
    setSaving(true);
    setError(false);
    try {
      await save(value);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Page bottom={28}>
      <View className="gap-4">
        <View className="mb-2 gap-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            className="h-11 w-11 items-center justify-center rounded-full"
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.lavender : colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
            })}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          >
            <ChevronLeft size={23} color={colors.ink} />
          </Pressable>
          <View accessibilityRole="header">
            <Copy strong size={36}>
              Settings
            </Copy>
          </View>
        </View>
        <Card>
          <View className="gap-1">
            <Copy strong size={21}>
              Appearance
            </Copy>
            <Copy muted size={14}>
              {descriptions[appearance]}
            </Copy>
          </View>
          <View
            className="flex-row gap-2"
            accessibilityRole="radiogroup"
            accessibilityLabel="Appearance"
          >
            {options.map(({ value, label, Icon }) => {
              const selected = value === appearance;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  accessibilityState={{ checked: selected, disabled: saving }}
                  disabled={saving}
                  className="flex-1 items-center gap-2 rounded-2xl px-1 py-2"
                  style={({ pressed }) => ({
                    backgroundColor:
                      selected || pressed ? colors.lavender : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? violet : colors.line,
                  })}
                  onPress={() => void choose(value)}
                >
                  <View
                    className="relative h-14 w-full items-center justify-center overflow-hidden rounded-xl border"
                    style={{
                      backgroundColor: value === "dark" ? "#22232E" : "#F6F1FF",
                      borderColor: value === "dark" ? "#424457" : "#E7DDF8",
                    }}
                  >
                    {value === "system" && (
                      <View
                        className="absolute inset-y-0 right-0 w-1/2"
                        style={{ backgroundColor: "#DED1F5" }}
                      />
                    )}
                    <Icon
                      size={23}
                      color={value === "dark" ? "#DDD1FF" : "#6849A8"}
                    />
                  </View>
                  <Copy strong={selected} size={13}>
                    {label}
                  </Copy>
                  <View
                    className="h-4 w-4 items-center justify-center rounded-full border"
                    style={{
                      borderColor: selected ? violet : colors.muted,
                      backgroundColor: selected ? violet : undefined,
                    }}
                  >
                    {selected && (
                      <Check
                        size={11}
                        strokeWidth={3}
                        color={dark ? colors.background : "#FFFFFF"}
                      />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
          {error && (
            <View accessibilityRole="alert">
              <Copy>Couldn’t save appearance. Try again.</Copy>
            </View>
          )}
        </Card>
        <Card>
          <View className="flex-row items-center gap-3">
            <IconTile tone="lavender">
              <ShieldCheck size={23} color={violet} />
            </IconTile>
            <View className="flex-1 gap-1">
              <Copy strong>Privacy</Copy>
              <Copy muted size={14}>
                Routine stores your data on this device.
              </Copy>
            </View>
          </View>
        </Card>
      </View>
    </Page>
  );
}
