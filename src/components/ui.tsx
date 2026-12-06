import { PropsWithChildren, ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ReduceMotion,
} from "react-native-reanimated";
import { useTheme } from "../theme/appearance";
import { motion } from "../theme/tokens";
import { BottomNavBar } from "./ui/bottom-nav-bar";

export function Page({
  children,
  navigation = false,
  bottom = navigation ? 80 : 108,
  sheet = false,
  taskCanvas = false,
}: PropsWithChildren<{
  bottom?: number;
  navigation?: boolean;
  sheet?: boolean;
  taskCanvas?: boolean;
}>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: taskCanvas ? colors.taskCanvas : colors.background,
      }}
    >
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: sheet ? 24 : insets.top + 16,
          paddingHorizontal: 22,
          paddingBottom: insets.bottom + bottom,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {navigation && (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 22,
            right: 22,
            bottom: insets.bottom + 12,
          }}
        >
          <BottomNavBar />
        </View>
      )}
    </View>
  );
}
export function Copy({
  children,
  size = 16,
  muted = false,
  strong = false,
}: PropsWithChildren<{ size?: number; muted?: boolean; strong?: boolean }>) {
  const { colors } = useTheme();
  return (
    <Text
      style={{
        color: muted ? colors.muted : colors.ink,
        fontSize: size,
        fontWeight: strong ? "700" : "400",
      }}
    >
      {children}
    </Text>
  );
}
export function Card({
  children,
  tone = "surface",
}: PropsWithChildren<{ tone?: "surface" | "peach" | "olive" | "lavender" }>) {
  const { colors } = useTheme();
  return (
    <View
      className="gap-3 rounded-[26px] p-5"
      style={{ backgroundColor: colors[tone] }}
    >
      {children}
    </View>
  );
}
export function Action({
  label,
  onPress,
  icon,
  selected,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  function animate(value: number) {
    scale.set(
      withSpring(value, {
        ...motion.press,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animate(0.96)}
        onPressOut={() => animate(1)}
        className="min-h-11 flex-row items-center justify-between gap-2 rounded-2xl px-3 py-2"
        style={{
          backgroundColor: selected ? colors.peach : colors.surface,
          opacity: disabled ? 0.55 : 1,
        }}
      >
        {icon}
        <Copy strong>{label}</Copy>
      </Pressable>
    </Animated.View>
  );
}
