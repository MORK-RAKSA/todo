import { type PropsWithChildren, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme/appearance";

export function IconTile({
  children,
  tone = "peach",
}: PropsWithChildren<{ tone?: "peach" | "olive" | "lavender" }>) {
  const { colors } = useTheme();
  return (
    <View
      className="h-11 w-11 items-center justify-center rounded-[15px]"
      style={{ backgroundColor: colors[tone] }}
    >
      {children}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  tone = "orange",
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  tone?: "orange" | "violet";
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-14 flex-row items-center justify-center gap-2 rounded-full px-5 py-3"
      style={{ backgroundColor: tone === "violet" ? "#6849A8" : colors.orange }}
    >
      {icon}
      <Text
        className="text-base font-bold"
        style={{ color: tone === "violet" ? "#FFFFFF" : "#302820" }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
